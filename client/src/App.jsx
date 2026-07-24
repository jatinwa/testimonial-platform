import { Routes, Route } from "react-router-dom";
import Header from "./components/Header.jsx";
import SubmitPage from "./pages/SubmitPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import WallPage from "./pages/WallPage.jsx";

export default function App() {
  return (
    <div className="min-h-svh bg-[#faf9fc]">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Routes>
          <Route path="/" element={<SubmitPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/wall" element={<WallPage />} />
        </Routes>
      </main>
    </div>
  );
}
