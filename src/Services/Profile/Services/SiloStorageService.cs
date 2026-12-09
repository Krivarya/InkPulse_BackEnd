using Amazon.S3;
using Amazon.S3.Model;
using Amazon.S3.Util;

namespace InkPulse.Services;

public class SiloStorageService
{
    private static readonly HashSet<string> AllowedImageTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    };

    private readonly IAmazonS3 _s3;
    private readonly string _endpoint;
    private readonly string _bucket;
    private bool _bucketChecked;

    public SiloStorageService(IConfiguration config)
    {
        _endpoint = (config["Silo:Endpoint"] ?? "http://localhost:9000").TrimEnd('/');
        _bucket = config["Silo:Bucket"] ?? "inkpulse-avatars";

        var accessKey = config["SILO_ROOT_USER"]
            ?? throw new InvalidOperationException("SILO_ROOT_USER is not configured.");
        var secretKey = config["SILO_ROOT_PASSWORD"]
            ?? throw new InvalidOperationException("SILO_ROOT_PASSWORD is not configured.");

        var s3Config = new AmazonS3Config
        {
            ServiceURL = _endpoint,
            ForcePathStyle = true
        };

        _s3 = new AmazonS3Client(accessKey, secretKey, s3Config);
    }

    public static bool IsAllowedImage(string? contentType) =>
        !string.IsNullOrWhiteSpace(contentType) && AllowedImageTypes.Contains(contentType);

    public string? GetPublicUrl(string? key) =>
        string.IsNullOrWhiteSpace(key) ? null : $"{_endpoint}/{_bucket}/{key}";

    public async Task<string> UploadAsync(
        Stream stream,
        string contentType,
        string folder,
        string originalFileName,
        CancellationToken ct = default)
    {
        await EnsureBucketExistsAsync(ct);

        var ext = Path.GetExtension(originalFileName);
        if (string.IsNullOrWhiteSpace(ext))
            ext = contentType.ToLowerInvariant() switch
            {
                "image/png" => ".png",
                "image/webp" => ".webp",
                "image/gif" => ".gif",
                _ => ".jpg"
            };

        var key = $"{folder.Trim('/')}/{Guid.NewGuid():N}{ext.ToLowerInvariant()}";

        var request = new PutObjectRequest
        {
            BucketName = _bucket,
            Key = key,
            InputStream = stream,
            ContentType = contentType
        };

        await _s3.PutObjectAsync(request, ct);
        return key;
    }

    public async Task DeleteAsync(string? key, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(key))
            return;

        await _s3.DeleteObjectAsync(_bucket, key, ct);
    }

    private async Task EnsureBucketExistsAsync(CancellationToken ct)
    {
        if (_bucketChecked)
            return;

        if (!await AmazonS3Util.DoesS3BucketExistV2Async(_s3, _bucket))
        {
            await _s3.PutBucketAsync(new PutBucketRequest { BucketName = _bucket }, ct);

            var publicReadPolicy = $$"""
                {
                  "Version": "2012-10-17",
                  "Statement": [
                    {
                      "Effect": "Allow",
                      "Principal": "*",
                      "Action": ["s3:GetObject"],
                      "Resource": ["arn:aws:s3:::{{_bucket}}/*"]
                    }
                  ]
                }
                """;

            await _s3.PutBucketPolicyAsync(new PutBucketPolicyRequest
            {
                BucketName = _bucket,
                Policy = publicReadPolicy
            }, ct);
        }

        _bucketChecked = true;
    }
}
