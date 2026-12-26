# Xiorah watch store

## Run on your computer
1. Install Node.js and VS Code. Create a free MongoDB Atlas cluster and copy the connection string.
2. In `backend/`: `npm install`
3. Copy `.env.example` to `.env` and fill it in.
   Get the password hash with `npm run hash -- "YourStrongPassword"`.
4. `npm run seed` (Slate, InTime and 20 sample watches), then `npm start`.
5. Open `frontend/index.html` with the VS Code "Live Server" extension.
   Admin panel: `frontend/admin-login.html`.

## Before launch
- Edit `frontend/js/config.js`: Cloudinary details, API address.
- Cloudinary: Settings > Upload > add an **unsigned** upload preset. Restrict it to images and a
  size limit, because anyone who reads the site code can see the preset name.
- Delete or replace every "Sample" watch. Check the price and stock of Slate and InTime.

## Deploy
- Backend on Render: root directory `backend`, build `npm install`, start `npm start`,
  add the `.env` values as environment variables. Set FRONTEND_URL to your site address.
- Frontend on Netlify: publish the `frontend` folder, after setting `API` in config.js.
- In MongoDB Atlas > Network Access, allow your computer's IP and Render's outbound addresses.
