import { useState } from "react";
import { getToken, setToken } from "./api.js";
import AuthForm from "./components/AuthForm.jsx";
import Dashboard from "./components/Dashboard.jsx";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(getToken()));

  const logout = () => {
    setToken(null);
    setLoggedIn(false);
  };

  return (
    <div className="container">
      <header>
        <h1>JobTrack</h1>
        {loggedIn && <button className="link" onClick={logout}>Log out</button>}
      </header>
      {loggedIn ? <Dashboard onUnauthorized={logout} /> : <AuthForm onLogin={() => setLoggedIn(true)} />}
    </div>
  );
}
