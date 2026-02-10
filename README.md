# Recipe Optimizer - AI-Powered Recipe Recommendations

A smart recipe app that learns your taste and suggests recipes based on your mood and preferences.

## Features
- 🤖 AI-powered recipe recommendations using Google's free Gemini API
- 📝 Import recipes from URLs or add manually
- 🎯 Personalized suggestions based on your saved recipes
- 🚫 Learns from what you save and dismiss (implicit feedback)
- 🥗 Dietary restrictions and preferences
- 💾 All data stored locally in your browser

## Setup (100% Free)

### 1. Get a Free Google AI API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Get API Key" → "Create API Key"
4. Copy your API key

**Important:** The free tier gives you 1,500 requests per day - more than enough for personal use and demos!

### 2. Add Your API Key to the Code

Open `recipe-app.jsx` and replace `AIzaSyPlaceholder-Key-Will-Go-Here` with your actual API key (appears twice in the file).

### 3. Deploy to GitHub Pages (Free Hosting)

1. Create a new GitHub repository (e.g., `recipe-optimizer`)

2. Create an `index.html` file:

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Recipe Optimizer</title>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel" src="recipe-app.jsx"></script>
  <script type="text/babel">
    ReactDOM.render(<RecipeApp />, document.getElementById('root'));
  </script>
</body>
</html>
```

3. Push both files to your repo:
```bash
git add .
git commit -m "Initial commit"
git push origin main
```

4. Enable GitHub Pages:
   - Go to repo Settings → Pages
   - Source: Deploy from a branch
   - Branch: main
   - Click Save

Your app will be live at: `https://yourusername.github.io/recipe-optimizer`

## How to Use

1. **Add Recipes**: Import from URLs or add manually to build your collection
2. **Set Preferences**: Add dietary restrictions and ingredients you don't like
3. **Get Recommendations**: Describe your mood ("quick weeknight dinner", "comfort food", etc.)
4. **Learn & Improve**: The app learns from what you save and dismiss

## Tech Stack
- React (via CDN)
- Google Gemini 1.5 Flash API (free tier)
- Browser localStorage (no backend needed)
- GitHub Pages (free hosting)

## For Recruiters

This project demonstrates:
- AI API integration (Google Gemini)
- React component architecture
- State management with hooks
- LocalStorage for data persistence
- Clean, responsive UI/UX design
- Product thinking (implicit learning, user preferences)

**Total cost: $0** - Completely free to build, host, and share!

## Future Enhancements
- Recipe inventory management (from receipt photos)
- Grocery list generation
- Friend profiles for group dining
- Meal planning calendar
