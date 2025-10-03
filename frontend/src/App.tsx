import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./features/auth/auth";
import { RecoilRoot } from "recoil";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Dashboard from "./pages/DashboardPage";
import HomePage from "./pages/HomePage";
import ChatPage from "./pages/ChatPage";

const App = () => {
  return (
    <RecoilRoot>
      <Router>
        <Routes>
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />

          {/* ✅ Protected routes */}
          <Route
            index
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chatbox/:interviewId"
            element={
              <ProtectedRoute>
                <ChatPage />
              </ProtectedRoute>
            }
          />
          {/* <Route
            path="/candidate/:candidateId"
            element={
              <ProtectedRoute>
                <ViewInterviewPage />
              </ProtectedRoute>
            }
          /> */}
        </Routes>
      </Router>
    </RecoilRoot>
  );
};

export default App;
