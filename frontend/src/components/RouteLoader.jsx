import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

export default function RouteLoader() {
  const location = useLocation();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  if (!loading) return null;
  return (
    <div className="lu-route-loader">
      <div className="lu-route-loader-bar" />
    </div>
  );
}