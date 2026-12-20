import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { io } from "socket.io-client";
import API from "../services/api";
import Navbar from "../components/Navbar";
import CreatePost from "../components/CreatePost";
import PostCard from "../components/PostCard";
import { useToast } from "../context/ToastContext";

const FILTERS = ["Latest", "Most Liked", "Most Commented"];
const PAGE_LIMIT = 5;

// Automatically strips "/api" from VITE_API_URL so Socket.io connects to the root server URL
const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:9000/api"
).replace(/\/api\/?$/, "");

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalPosts, setTotalPosts] = useState(0);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("Latest");
  const { showToast } = useToast();

  const fetchPosts = async (pageNum = 1, append = false) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const { data } = await API.get(
        `/posts?page=${pageNum}&limit=${PAGE_LIMIT}`
      );

      const incoming = Array.isArray(data) ? data : data.posts || [];
      setPosts((prev) => {
        if (!append) return incoming;
        const existingIds = new Set(prev.map((p) => p._id));
        const uniqueNew = incoming.filter((p) => !existingIds.has(p._id));
        return [...prev, ...uniqueNew];
      });

      if (data.pagination) {
        setPage(data.pagination.page);
        setHasMore(data.pagination.hasMore);
        setTotalPosts(data.pagination.totalPosts);
      } else {
        setHasMore(false);
        setTotalPosts(incoming.length);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to load feed", "error");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchPosts(1, false);
  }, []);

  // Real-time Socket.io listener for likes, comments, new posts & deletes
  useEffect(() => {
    const socket = io(SOCKET_URL);

    socket.on("postCreated", (newPost) => {
      if (!newPost) return;
      setPosts((prev) => {
        if (prev.some((p) => p._id === newPost._id)) return prev;
        return [newPost, ...prev];
      });
      setTotalPosts((t) => t + 1);
    });

    socket.on("postUpdated", (updatedPost) => {
      if (!updatedPost) return;
      setPosts((prev) =>
        prev.map((p) => (p._id === updatedPost._id ? updatedPost : p))
      );
    });

    socket.on("postDeleted", (postId) => {
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      setTotalPosts((t) => Math.max(0, t - 1));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handlePostCreated = (newPost) => {
    if (!newPost) return;
    setPosts((prev) => {
      if (prev.some((p) => p._id === newPost._id)) return prev;
      return [newPost, ...prev];
    });
    setTotalPosts((t) => t + 1);
  };

  const handlePostUpdated = (updatedPost) => {
    if (!updatedPost) return;
    setPosts((prev) =>
      prev.map((p) => (p._id === updatedPost._id ? updatedPost : p))
    );
  };

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
    setTotalPosts((t) => Math.max(0, t - 1));
  };

  const visiblePosts = useMemo(() => {
    let list = [...posts];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.content?.toLowerCase().includes(q) ||
          p.user?.username?.toLowerCase().includes(q)
      );
    }

    if (activeFilter === "Most Liked") {
      list.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
    } else if (activeFilter === "Most Commented") {
      list.sort(
        (a, b) => (b.comments?.length || 0) - (a.comments?.length || 0)
      );
    }

    return list;
  }, [posts, search, activeFilter]);

  return (
    <div className="lu-page">
      <Navbar />

      <main className="lu-container">
        <div className="lu-page-intro">
          <h1>Community Feed</h1>
          <p>Share updates, photos, and join conversations on LINKUP.</p>
        </div>

        <CreatePost onPostCreated={handlePostCreated} />

        <div className="lu-toolbar">
          <div className="lu-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search posts or usernames..."
            />
          </div>

          <div className="lu-filters">
            {FILTERS.map((label) => (
              <button
                key={label}
                type="button"
                className={`lu-pill ${activeFilter === label ? "active" : ""}`}
                onClick={() => setActiveFilter(label)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="lu-card lu-empty">Loading feed...</div>
        ) : visiblePosts.length ? (
          <>
            {visiblePosts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
              />
            ))}

            {hasMore && !search.trim() && (
              <div style={{ textAlign: "center", margin: "16px 0 32px" }}>
                <button
                  type="button"
                  className="lu-btn-primary"
                  disabled={loadingMore}
                  onClick={() => fetchPosts(page + 1, true)}
                >
                  {loadingMore
                    ? "Loading more..."
                    : `Load more posts (${posts.length} of ${totalPosts})`}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="lu-card lu-empty">
            No posts match your search yet. Create the first post above!
          </div>
        )}
      </main>
    </div>
  );
}