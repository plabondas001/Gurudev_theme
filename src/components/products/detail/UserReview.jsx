import React, { useState } from "react";
import { toast } from "react-toastify";
import { useLocation, useNavigate } from "react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { apiCreateReview } from "../../../api/authApi";
import BasicRating from "./Rating";

const MAX_IMAGES = 4;

/**
 * Review form. Only customers with a delivered order of this product can submit;
 * the backend enforces that and new reviews wait for staff approval.
 */
const UserReview = ({ product, onReviewSubmitted, title = "Add Your Review", compact = false }) => {
  const { isAuthenticated, getAccessToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [images, setImages] = useState([]); // [{ file, preview }]
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    setImages((prev) => {
      const room = MAX_IMAGES - prev.length;
      if (files.length > room) toast.info(`You can attach up to ${MAX_IMAGES} photos.`);
      return [...prev, ...files.slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file) }))];
    });
  };

  const removeImage = (index) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index]?.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reviewText.trim()) return toast.error("Please enter a review.");

    if (!isAuthenticated) {
      toast.info("Please sign in to submit a review.");
      navigate("/signin", { state: { from: location } });
      return;
    }

    const token = getAccessToken();
    if (!token) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("product", product?.id);
      formData.append("rating", rating);
      formData.append("comment", reviewText.trim());
      images.forEach(({ file }) => formData.append("uploaded_images", file));

      const { ok, data } = await apiCreateReview(token, formData);

      if (ok) {
        toast.success("Thanks! Your review will appear once it is approved.");
        images.forEach(({ preview }) => URL.revokeObjectURL(preview));
        setReviewText("");
        setRating(5);
        setImages([]);
        setSubmitted(true);
        if (onReviewSubmitted && data) {
          onReviewSubmitted(data);
        }
      } else {
        const msg =
          data?.detail ||
          data?.non_field_errors?.[0] ||
          data?.comment?.[0] ||
          data?.rating?.[0] ||
          "Failed to submit review. Please try again.";
        toast.error(msg);
      }
    } catch {
      toast.error("An error occurred while submitting your review.");
    } finally {
      setSubmitting(false);
    }
  };

  const wrapperClass = compact
    ? "rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
    : "mt-12 overflow-hidden rounded-3xl border bg-white shadow-xl shadow-gray-200/60 p-6 md:p-8 border-primary";

  if (submitted) {
    return (
      <section className={wrapperClass}>
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-primary" />
          <div>
            <h3 className="font-bold text-lg text-gray-900">Thanks for your review!</h3>
            <p className="mt-1 text-sm text-gray-500">
              It is waiting for approval and will appear on the product page soon.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const fieldId = `product-review-${product?.id ?? "new"}`;

  return (
    <section className={wrapperClass}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor={fieldId}
            className={`mb-3 border-b-2 pb-2 block w-fit border-primary font-bold text-gray-950 ${compact ? "text-lg" : "text-2xl"}`}
          >
            {title}
          </label>

          <h3 className={`font-bold mt-6 text-gray-900 ${compact ? "text-base" : "text-xl"}`}>Overall Rating</h3>

          {/* Rating */}
          <BasicRating value={rating} setValue={setRating} />

          <textarea
            id={fieldId}
            name="review"
            rows={4}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Share details of your experience with this product..."
            className="min-h-24 mt-4 w-full resize-y rounded-xl border border-gray-300 bg-white px-5 py-4 text-sm leading-6 text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/15"
          />

          {/* Photo Upload Option */}
          <div className="mt-4">
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
              Attach Photos (Optional, up to {MAX_IMAGES})
            </label>
            <div className="flex flex-wrap items-center gap-4">
              {images.length < MAX_IMAGES && (
                <label className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer transition border border-gray-300">
                  Choose Images
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              )}
              {images.map(({ preview }, index) => (
                <div key={preview} className="relative w-14 h-14 rounded-xl border overflow-hidden shadow-sm">
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label="Remove photo"
                    className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px]"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Only customers who received this product can review it. Reviews appear after approval.
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl cursor-pointer bg-primary hover:bg-primary/90 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-primary/20 transition duration-200 flex items-center gap-2 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
            </>
          ) : (
            "Submit Product Review"
          )}
        </button>
      </form>
    </section>
  );
};

export default UserReview;
