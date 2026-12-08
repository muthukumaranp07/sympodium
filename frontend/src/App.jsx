import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Toaster } from "sonner";
import Navbar from "./components/layout/Navbar";
import PageTransition from "./components/layout/PageTransition";
import Footer from "./components/layout/Footer";
import HomePage from "./pages/HomePage";
import EventsPage from "./pages/EventsPage";
import EventDetailsPage from "./pages/EventDetailsPage";
import ConfirmationPage from "./pages/ConfirmationPage";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/admin/ProtectedRoute";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import ParticipantMgmtPage from "./pages/ParticipantMgmtPage";

function ScrollToPage() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function NotFound() {
  return <main className="wrap empty"><p className="label">404</p><h1>Page not found</h1>
    <Link to="/events" className="button">Browse events</Link></main>;
}

export default function App() {
  return <BrowserRouter><AuthProvider><ScrollToPage/><Routes>
    <Route element={<PageTransition><Outlet/></PageTransition>}>
    <Route path="/admin/login" element={<AdminLoginPage/>}/>
    <Route element={<ProtectedRoute/>}>
      <Route path="/admin/dashboard" element={<AdminDashboardPage/>}/>
      <Route path="/admin/participants" element={<ParticipantMgmtPage/>}/>
    </Route>
    </Route>
    <Route element={<><Navbar/><PageTransition><Outlet/></PageTransition><Footer/></>}>
    <Route path="/" element={<HomePage/>}/><Route path="/events" element={<EventsPage/>}/>
    <Route path="/events/:slug" element={<EventDetailsPage/>}/>
    <Route path="/confirmation/:code" element={<ConfirmationPage/>}/>
    <Route path="*" element={<NotFound/>}/>
    </Route>
  </Routes><Toaster position="top-right" richColors /></AuthProvider></BrowserRouter>;
}
