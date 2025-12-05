import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../redux/cartSlice";
import { useNavigate } from "react-router-dom";

function ProductList() {
  const [products, setProducts] = useState([]);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cart = useSelector((state) => state.cart.items);

  useEffect(() => {
    fetch("https://fakestoreapi.com/products")
      .then((res) => res.json())
      .then((data) => setProducts(data));
  }, []);

  const isInCart = (id) => cart.some((item) => item.id === id);

  return (
    <div className="container py-4">
      <div className="row g-4">
        {products.map((product) => (
          <div className="col-md-3" key={product.id}>
            <div className="card shadow-lg h-100">

              <div className="text-center p-4 bg-light">
                <img
                  src={product.image}
                  alt={product.title}
                  style={{ height: "200px", objectFit: "contain" }}
                />
              </div>

              <div className="card-body d-flex flex-column">
                <h6 className="fw-bold">{product.title}</h6>
                <p className="text-muted small">{product.category.toUpperCase()}</p>
                <h5 className="text-success">₹ {product.price}</h5>

                {isInCart(product.id) ? (
                  <button
                    className="btn btn-success mt-auto"
                    onClick={() => navigate("/cart")}
                  >
                    Go to Cart
                  </button>
                ) : (
                  <button
                    className="btn btn-primary mt-auto"
                    onClick={() => dispatch(addToCart(product))}
                  >
                    Add to Cart
                  </button>
                )}
              </div>

            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProductList;
