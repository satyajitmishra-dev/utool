// src/components/support/tool-reviews-section.tsx

"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Star, MessageSquare, ShieldCheck, Sparkles, Plus, ChevronUp } from "lucide-react";
import { fetchToolReviewsAction } from "@/app/actions/support";
import { ReviewForm } from "@/components/support/review-form";
import { Button } from "@/components/ui/button";

interface ReviewItem {
  id: string;
  uid?: string | null;
  name: string;
  email: string;
  photoURL?: string | null;
  rating: number;
  message: string;
  toolSlug: string;
  screenshotUrl?: string | null;
  createdAt: string;
}

interface ToolReviewsSectionProps {
  toolSlug: string;
  toolName: string;
}

function timeAgo(dateString: string): string {
  try {
    const date = new Date(dateString);
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    let interval = Math.floor(seconds / 31536000);
    if (interval >= 1) return `${interval}y ago`;
    interval = Math.floor(seconds / 2592000);
    if (interval >= 1) return `${interval}mo ago`;
    interval = Math.floor(seconds / 86400);
    if (interval >= 1) return `${interval}d ago`;
    interval = Math.floor(seconds / 3600);
    if (interval >= 1) return `${interval}h ago`;
    interval = Math.floor(seconds / 60);
    if (interval >= 1) return `${interval}m ago`;
    return "just now";
  } catch {
    return "recently";
  }
}

export function ToolReviewsSection({ toolSlug, toolName }: ToolReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      const res = await fetchToolReviewsAction(toolSlug);
      if (res.success && res.reviews) {
        setReviews(res.reviews as ReviewItem[]);
      }
    } catch (e) {
      console.warn("Failed to load tool reviews", e);
    } finally {
      setLoading(false);
    }
  }, [toolSlug]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await fetchToolReviewsAction(toolSlug);
        if (!ignore && res.success && res.reviews) {
          setReviews(res.reviews as ReviewItem[]);
        }
      } catch (e) {
        console.warn("Failed to load tool reviews", e);
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [toolSlug]);

  const count = reviews.length;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const average = count > 0 ? parseFloat((sum / count).toFixed(1)) : 0;

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const ratingKey = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[ratingKey]++;
  });

  return (
    <section className="space-y-6 pt-6 border-t border-border/60">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            User Reviews & Ratings
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Verified feedback from users who processed files with {toolName}.
          </p>
        </div>

        <Button
          variant={showForm ? "outline" : "primary"}
          size="sm"
          onClick={() => setShowForm(!showForm)}
          className="self-start sm:self-auto gap-1.5"
        >
          {showForm ? (
            <>
              <ChevronUp className="h-4 w-4" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              <span>Write a Review</span>
            </>
          )}
        </Button>
      </div>

      {/* Review submission form */}
      {showForm && (
        <div className="max-w-2xl animate-fade-in">
          <ReviewForm
            toolSlug={toolSlug}
            onSuccess={() => {
              setShowForm(false);
              loadReviews();
            }}
          />
        </div>
      )}

      {/* Aggregates Summary */}
      {count > 0 && (
        <div className="flex flex-col md:flex-row gap-8 items-start md:items-center justify-between border border-border rounded-2xl p-6 bg-card/40 backdrop-blur-xs">
          <div className="flex items-center gap-4">
            <div className="text-center md:text-left">
              <div className="text-display-md font-black text-foreground leading-none">
                {average}
              </div>
              <div className="flex justify-center md:justify-start items-center gap-0.5 mt-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4.5 w-4.5 ${
                      s <= Math.round(average)
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/20"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2 font-medium">
                Based on {count} {count === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>

          {/* Rating Distribution Bars */}
          <div className="w-full md:max-w-xs space-y-2">
            {[5, 4, 3, 2, 1].map((stars) => {
              const countForStars = distribution[stars as 1 | 2 | 3 | 4 | 5];
              const percentage = count > 0 ? (countForStars / count) * 100 : 0;
              return (
                <div key={stars} className="flex items-center gap-3 text-xs">
                  <span className="w-3 text-muted-foreground font-semibold">{stars}</span>
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400 shrink-0" />
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-muted-foreground font-medium">
                    {Math.round(percentage)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Review List items */}
      {loading ? (
        <div className="py-8 text-center text-xs text-muted-foreground">
          Loading reviews...
        </div>
      ) : count === 0 ? (
        <div className="text-center py-10 border border-dashed border-border rounded-2xl bg-card/20 space-y-3">
          <MessageSquare className="h-8 w-8 text-muted-foreground/30 mx-auto" />
          <h4 className="text-sm font-semibold text-muted-foreground">No reviews yet</h4>
          <p className="text-xs text-muted-foreground/60 max-w-sm mx-auto">
            Be the first to share your experience with {toolName}!
          </p>
          {!showForm && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowForm(true)}
              className="mt-2"
            >
              Share Your Feedback
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {reviews.map((review) => {
            const initials = review.name
              ? review.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()
              : "?";

            return (
              <div
                key={review.id}
                className="border border-border/80 rounded-2xl p-5 bg-card/30 hover:bg-card/50 transition-all flex flex-col md:flex-row gap-4 items-start"
              >
                {/* Avatar */}
                <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-xs shrink-0 select-none">
                  {review.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={review.photoURL}
                      alt={review.name}
                      className="h-full w-full rounded-xl object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>

                {/* Review Body */}
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        {review.name}
                        {review.uid && (
                          <span
                            title="Verified User"
                            className="inline-flex items-center text-primary"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 fill-primary/15" />
                          </span>
                        )}
                      </h4>
                      <p className="text-[10px] text-muted-foreground font-medium">
                        {timeAgo(review.createdAt)}
                      </p>
                    </div>

                    {/* Review rating */}
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-3 w-3 ${
                            s <= review.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/10"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {review.message}
                  </p>

                  {/* Optional Screenshot */}
                  {review.screenshotUrl && (
                    <div className="pt-2">
                      <a
                        href={review.screenshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-all"
                      >
                        <Star className="h-3 w-3 shrink-0" />
                        <span>View Attached Screenshot</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
