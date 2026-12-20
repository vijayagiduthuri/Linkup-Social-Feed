# LINKUP

LINKUP is a simple full-stack social media app I built for the **3W Full Stack Internship Assignment (Task 1)**[cite: 5]. Users can sign up, share text or photo posts, view everyone's posts in a live feed, like and comment, and manage their profile.

- **GitHub:**  https://github.com/vijayagiduthuri/Linkup-Social-Feed.git

## What It Can Do
- **Accounts & Login:** Sign up with email OTP verification, log in, and update your password or profile photo anytime.
- **Create Posts:** Post just text, just an image, or both[cite: 6]. Works with phone photos too—HEIC images get previewed right away in the browser and converted to JPG on upload via Cloudinary.
- **Real-Time Feed:** Powered by Socket.io, so new posts, likes, comments, and deletes show up instantly across open tabs without refreshing.
- **Likes & Comments:** Shows total counts and remembers who liked or commented on each post[cite: 6].
- **Pagination:** Loads posts in batches with a **Load more posts** button instead of dumping everything at once.
- **Search & Filters:** Quickly search by text or username and sort by Latest, Most Liked, or Most Commented.
- **Profile Page:** Check your own posts, posts you liked, and posts you commented on. Click any profile or post photo to view it full screen.

## Built With
- **Frontend:** React (Vite), Lucide Icons, Socket.io Client, `heic2any`, plain CSS (no Tailwind)[cite: 5, 7]
- **Backend:** Node.js, Express, Socket.io, Multer + Cloudinary, JWT[cite: 5, 7]
- **Database:** MongoDB Atlas (just two collections: `users` and `posts`)[cite: 5, 7, 8]

## How to Run It Locally

### 1. Clone the project
```bash
git clone https://github.com/vijayagiduthuri/Linkup-Social-Feed.git
cd mini-social-a/pp