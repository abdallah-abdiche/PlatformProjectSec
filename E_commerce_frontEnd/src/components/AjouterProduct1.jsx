import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useState } from "react";
import { useProducts } from "../context/ProductContext";
import { uploadImageApi } from "../api/admin";
import { useNavigate, Link } from "react-router-dom";
import Footer from "./Footer";
import "../css/AjouterProduct1.css";

const productSchema = yup.object({
  name: yup.string().required("Name is required"),
  price: yup
    .number()
    .typeError("Price must be a number")
    .required("Price is required")
    .positive("Price must be > 0"),
  category: yup.string().required("Category is required"),
  description: yup.string(),
  quantity: yup
    .number()
    .typeError("Quantity must be a number")
    .integer()
    .min(0, "Quantity must be at least 0"),
}).required();

function AjouterProduct1() {
  const { addProduct } = useProducts();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(productSchema),
  });

  const [imgSrc, setImgSrc] = useState("");
  const [imgError, setImgError] = useState("");

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImgError("");
    setUploadingImg(true);

    try {
      const res = await uploadImageApi(file);
      if (res.url) {
        setImgSrc(res.url);
      }
    } catch (err) {
      console.warn("Upload fallback to base64 preview", err);
      const reader = new FileReader();
      reader.onload = () => setImgSrc(reader.result);
      reader.readAsDataURL(file);
    } finally {
      setUploadingImg(false);
    }
  };

  const onSubmit = async (data) => {
    if (!imgSrc) {
      setImgError("Please select a product image.");
      return;
    }
    setSubmitting(true);
    setApiError("");

    try {
      await addProduct({
        ...data,
        img: imgSrc,
      });
      navigate("/");
    } catch (err) {
      console.error("Add product error:", err);
      setApiError(err.message || "Failed to add product. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", backgroundColor: "var(--bg-primary)" }}>
      <div className="add-product-wrapper animate-slide-up" style={{ flexGrow: 1 }}>
        <div style={{ maxWidth: "640px", margin: "0 auto 24px" }}>
          <Link to="/" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <i className="fa-solid fa-arrow-left"></i> Back to Collection
          </Link>
        </div>

        <div className="add-product-header">
          <span className="add-product-tag">Catalogue</span>
          <h1 className="add-product-title">Add a Product</h1>
          <div className="add-product-divider" />
        </div>

        <form className="add-product-form" onSubmit={handleSubmit(onSubmit)}>
          {apiError && <div className="form-error" style={{ marginBottom: "12px" }}>{apiError}</div>}

          {/* Image file picker */}
          <div className="form-group">
            <label htmlFor="img">Product Image (Upload from Local Disk)</label>
            <input
              type="file"
              id="img"
              accept="image/*"
              onChange={handleImageChange}
              className="file-input"
            />
            {uploadingImg && <span style={{ fontSize: "0.8rem", color: "var(--text-tertiary)" }}><i className="fa-solid fa-circle-notch fa-spin"></i> Uploading to server...</span>}
            {imgError && <p className="form-error">{imgError}</p>}

            {imgSrc ? (
              <img className="img-preview" src={imgSrc} alt="Preview" />
            ) : (
              <div className="img-preview-placeholder">
                <i className="fa-regular fa-image" />
                Image preview will appear here
              </div>
            )}
          </div>

          {/* Name */}
          <div className="form-group">
            <label htmlFor="name">Name</label>
            <input type="text" id="name" placeholder="Product name" {...register("name")} />
            {errors.name && <p className="form-error">{errors.name.message}</p>}
          </div>

          {/* Price + Quantity */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price">Price ($)</label>
              <input type="number" step="0.01" id="price" placeholder="0.00" {...register("price")} />
              {errors.price && <p className="form-error">{errors.price.message}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="quantity">Quantity</label>
              <input type="number" id="quantity" placeholder="10" defaultValue="10" {...register("quantity")} />
              {errors.quantity && <p className="form-error">{errors.quantity.message}</p>}
            </div>
          </div>

          {/* Category */}
          <div className="form-group">
            <label htmlFor="category">Category</label>
            <input type="text" id="category" placeholder="e.g. Audio, Wearables, Apparel, Living..." {...register("category")} />
            {errors.category && <p className="form-error">{errors.category.message}</p>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea id="description" placeholder="Short product description..." {...register("description")} />
            {errors.description && <p className="form-error">{errors.description.message}</p>}
          </div>

          <button type="submit" className="add-product-submit" disabled={submitting || uploadingImg}>
            {submitting ? (
              <i className="fa-solid fa-spinner fa-spin" />
            ) : (
              <i className="fa-solid fa-plus" />
            )}
            {submitting ? "Adding Product..." : "Add Product"}
          </button>
        </form>
      </div>

      <Footer />
    </div>
  );
}

export default AjouterProduct1;
