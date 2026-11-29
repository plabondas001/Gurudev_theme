import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router";
import { CheckCircle2, Clock, EyeOff, Loader2, PackageSearch } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiGetReviewableItems } from "../api/authApi";
import UserReview from "../components/products/detail/UserReview";

const REVIEW_STATE = {
  pending: { label: "Awaiting approval", Icon: Clock, className: "bg-amber-50 text-amber-700 border-amber-200" },
  published: { label: "Published", Icon: CheckCircle2, className: "bg-primary/10 text-primary border-primary/20" },
  hidden: { label: "Not published", Icon: EyeOff, className: "bg-gray-100 text-gray-600 border-gray-200" },
};

/** "Review your order" page, linked from the post-delivery email and notification. */
const OrderReview = () => {
  const { orderId } = useParams();
  const location = useLocation();
  const { ready, isAuthenticated, getAccessToken } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready || !isAuthenticated) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      const { ok, status, data } = await apiGetReviewableItems(getAccessToken(), orderId);
      if (cancelled) return;
      if (ok) {
        setItems(Array.isArray(data) ? data : []);
      } else {
        setError(status === 404 ? "We couldn't find this order in your account." : "Could not load your order. Please try again.");
      }
      setLoading(false);
    };
    load().catch(() => {
      if (!cancelled) {
        setError("Could not load your order. Please try again.");
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ready, isAuthenticated, getAccessToken, orderId]);

  if (ready && !isAuthenticated) {
    return <Navigate to="/signin" replace state={{ from: location }} />;
  }

  const markReviewed = (productId) =>
    setItems((prev) =>
      prev.map((it) => (it.product === productId ? { ...it, already_reviewed: true, review_status: "pending" } : it))
    );

  const remaining = items.filter((it) => !it.already_reviewed).length;

  return (
    <div className="min-h-screen bg-gray-50 py-10 md:py-14">
      <div className="max-w-3xl mx-auto px-4">
        <div className="mb-8 text-center">
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">Review your order #{orderId}</h1>
          <p className="mt-2 text-sm text-gray-500">
            Your feedback helps other shoppers. Reviews appear on the product page after approval.
          </p>
        </div>

        {!ready || loading ? (
          <div className="flex justify-center py-16 text-primary">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm font-medium text-red-700">
            {error}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center">
            <PackageSearch className="mx-auto h-10 w-10 text-gray-400" />
            <h2 className="mt-3 text-lg font-bold text-gray-900">Nothing to review yet</h2>
            <p className="mt-2 text-sm text-gray-500">
              You can review products once your order has been delivered.
            </p>
            <Link
              to={`/track?order=${encodeURIComponent(orderId)}`}
              className="mt-5 inline-block rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary/90"
            >
              Track this order
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {remaining === 0 && (
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 text-center text-sm font-semibold text-primary">
                You have reviewed every product in this order. Thank you!
              </div>
            )}

            {items.map((item) => {
              const state = REVIEW_STATE[item.review_status];
              return (
                <div key={item.product} className="space-y-3">
                  <Link
                    to={`/product/${item.slug}`}
                    className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm hover:border-primary/40"
                  >
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="h-16 w-16 rounded-xl object-cover border border-gray-100" />
                    ) : (
                      <div className="h-16 w-16 rounded-xl bg-gray-100" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-gray-900">{item.name}</p>
                      {state && (
                        <span className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${state.className}`}>
                          <state.Icon size={12} /> {state.label}
                        </span>
                      )}
                    </div>
                  </Link>

                  {!item.already_reviewed && (
                    <UserReview
                      compact
                      title={`Review ${item.name}`}
                      product={{ id: item.product }}
                      onReviewSubmitted={() => markReviewed(item.product)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderReview;
