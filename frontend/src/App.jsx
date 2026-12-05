import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ChatContextProvider } from "./chatContext.jsx";
import Navbar from "./components/Navbar.jsx";
import ChatBot from "./components/ChatBot.jsx";
import Home from "./pages/Home.jsx";
import Learn from "./pages/Learn.jsx";
import TopicFinder from "./pages/TopicFinder.jsx";
import MyPlan from "./pages/MyPlan.jsx";
import Library from "./pages/Library.jsx";
import SavedPlans from "./pages/SavedPlans.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <ChatContextProvider>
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
        {/* One chatbot, mounted in the layout, so it appears on every page and keeps the conversation while you navigate */}
        <ChatBot />
      </ChatContextProvider>
    </BrowserRouter>
  );
}
