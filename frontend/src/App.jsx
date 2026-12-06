import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ChatContextProvider } from "./chatContext.jsx";
import { AuthProvider, useAuth } from "./authContext.jsx";
import Navbar from "./components/Navbar.jsx";
import ChatBot from "./components/ChatBot.jsx";
import Home from "./pages/Home.jsx";
import Learn from "./pages/Learn.jsx";
import TopicFinder from "./pages/TopicFinder.jsx";
import MyPlan from "./pages/MyPlan.jsx";
import Library from "./pages/Library.jsx";
import SavedPlans from "./pages/SavedPlans.jsx";
import AuthPage from "./pages/AuthPage.jsx";

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <section className="section"><div className="container narrow"><p role="status">Checking your account...</p></div></section>;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

function ProtectedApp() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/topic-finder" element={<TopicFinder />} />
          <Route path="/my-plan" element={<MyPlan />} />
          <Route path="/library" element={<Library />} />
          <Route path="/saved-plans" element={<SavedPlans />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container">Research Navigator - a guide for students doing their first research paper.</div>
      </footer>
      <ChatBot />
    </>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/signup" element={<AuthPage />} />
      <Route path="*" element={<RequireAuth><ProtectedApp /></RequireAuth>} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ChatContextProvider>
          <AppRoutes />
        </ChatContextProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
