import { Routes, Route } from "react-router";
import { useAuth } from "./hooks/useAuth";
import Navbar from "./components/Navbar";
import { Footer } from "./components/Footer";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Customization from "./pages/Customization";
import MediaPage from "./pages/MediaPage";
import FitnessPage from "./pages/FitnessPage";
import WorkoutDetail from "./pages/WorkoutDetail";
import NutritionPage from "./pages/NutritionPage";
import SleepPage from "./pages/SleepPage";
import MoodPage from "./pages/MoodPage";
import NotFound from "./pages/NotFound";

function App() {
  const { loading } = useAuth();

  if (loading) {
    return <p className="muted center">Loading...</p>;
  }

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/customize" element={<Customization />} />
          <Route path="/media" element={<MediaPage />} />
          <Route path="/fitness" element={<FitnessPage />} />
          <Route path="/fitness/:id" element={<WorkoutDetail />} />
          <Route path="/nutrition" element={<NutritionPage />} />
          <Route path="/sleep" element={<SleepPage />} />
          <Route path="/mood" element={<MoodPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

export default App;
