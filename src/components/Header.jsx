import React from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
function Header() {
  const cartCount = useSelector((state) =>
    state.cart.items.reduce((sum, item) => sum + item.quantity, 0)
  );
  const navigate = useNavigate();
  const handlenavigate = () => {
    navigate('/')
  }
  return (
    <nav className="navbar navbar-dark bg-dark px-4">
      <span className="navbar-brand" onClick={handlenavigate}>My Store</span>

      <button className="btn btn-warning">
        🛒 Cart <span className="badge bg-danger">{cartCount}</span>
      </button>
    </nav>
  );
}
export default Header;
