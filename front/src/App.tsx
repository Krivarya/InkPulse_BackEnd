import { BrowserRouter, Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Fotter";
import Home from "./pages/Home";
import Masters from "./pages/Masters";
import Designers from "./pages/Designers";
import Cabinet from "./pages/Cabinet";
import Cabinet_edit from "./pages/Cabinet_edit";
import "./App.css";
import Noize1 from "./assets/var1.png";
import Questions from "./pages/Questions";
import Login from "./pages/Login";
import Reg from "./pages/Reg";
import Error from "./pages/Error";
import Cabinet_user from "./pages/Cabinet_user";
import UserProfile from "./pages/UserProfile";
import { AuthProvider } from "./context/AuthContext";
import Chats from "./pages/Chats";
import ChatPage from "./pages/ChatPage";
import Bookings from "./pages/Bookings";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col overflow-x-hidden">
          <Header />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/masters" element={<Masters />} />
              <Route path="/designers" element={<Designers />} />
              <Route path="/cabinet" element={<Cabinet />} />
              <Route path="/questions" element={<Questions />} />
              <Route path="/cabinet_edit" element={<Cabinet_edit />} />
              <Route path="/login" element={<Login />} />
              <Route path="/reg" element={<Reg />} />
              <Route path="/error" element={<Error />} />
              <Route path="/Cabinet_user" element={<Cabinet_user />} />
              <Route path="/profile/:id" element={<UserProfile />} />
              <Route path="/chats" element={<Chats />} />
              <Route path="/chats/:id" element={<ChatPage />} />
              <Route path="/bookings" element={<Bookings />} />
            </Routes>
          </main>
          <Footer>
            <img
              className=" absolute flex justify-end -bottom-50 -left-160 -z-1 scale-50"
              src={Noize1}
              alt="menu"
            ></img>
          </Footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;
