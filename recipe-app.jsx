import React, { useState, useEffect } from 'react';
import { Camera, Plus, X, Sparkles, ChefHat, Search, Heart, Trash2 } from 'lucide-react';

const RecipeApp = () => {
  const [recipes, setRecipes] = useState([]);
  const [preferences, setPreferences] = useState({
    dietary: [],
    dislikedIngredients: [],
    cuisinePreferences: []
  });
  const [view, setView] = useState('home'); // home, recipes, preferences, recommend
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [vibe, setVibe] = useState('');
  const [showAddRecipe, setShowAddRecipe] = useState(false);
  const [newRecipeUrl, setNewRecipeUrl] = useState('');
  const [manualRecipe, setManualRecipe] = useState({
    title: '',
    ingredients: '',
    instructions: '',
    cuisine: '',
    tags: ''
  });
  const [dismissedRecipes, setDismissedRecipes] = useState([]);

  // Load data from localStorage
  useEffect(() => {
    const savedRecipes = localStorage.getItem('recipes');
    const savedPreferences = localStorage.getItem('preferences');
    const savedDismissed = localStorage.getItem('dismissedRecipes');
    
    if (savedRecipes) setRecipes(JSON.parse(savedRecipes));
    if (savedPreferences) setPreferences(JSON.parse(savedPreferences));
    if (savedDismissed) setDismissedRecipes(JSON.parse(savedDismissed));
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('recipes', JSON.stringify(recipes));
  }, [recipes]);

  useEffect(() => {
    localStorage.setItem('preferences', JSON.stringify(preferences));
  }, [preferences]);

  useEffect(() => {
    localStorage.setItem('dismissedRecipes', JSON.stringify(dismissedRecipes));
  }, [dismissedRecipes]);

  const parseRecipeFromUrl = async (url) => {
    setLoading(true);
    try {
      // First fetch the webpage content
      const pageResponse = await fetch(url);
      const html = await pageResponse.text();
      
      // Extract text content (simple extraction, works for most recipe sites)
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const pageText = doc.body.innerText.substring(0, 5000); // Limit to first 5000 chars
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=AIzaSyBZNKUGhHPOeHUDowMbfaBN7J9JoRuS1sU`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Extract the recipe from this webpage content. Return ONLY a JSON object with this exact structure (no other text, no markdown):
{
  "title": "recipe name",
  "ingredients": ["ingredient 1", "ingredient 2"],
  "instructions": "step by step instructions",
  "cuisine": "cuisine type",
  "tags": ["tag1", "tag2"]
}

Webpage content:
${pageText}`
            }]
          }]
        })
      });

      const data = await response.json();
      let recipeText = data.candidates[0].content.parts[0].text;
      
      // Clean up the response - remove markdown code blocks if present
      recipeText = recipeText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      const recipe = JSON.parse(recipeText);
      recipe.id = Date.now();
      recipe.source = url;
      recipe.savedAt = new Date().toISOString();
      
      setRecipes([...recipes, recipe]);
      setNewRecipeUrl('');
      setShowAddRecipe(false);
    } catch (error) {
      alert('Failed to parse recipe. Try adding it manually.');
      console.error(error);
    }
    setLoading(false);
  };

  const addManualRecipe = () => {
    const recipe = {
      id: Date.now(),
      title: manualRecipe.title,
      ingredients: manualRecipe.ingredients.split('\n').filter(i => i.trim()),
      instructions: manualRecipe.instructions,
      cuisine: manualRecipe.cuisine,
      tags: manualRecipe.tags.split(',').map(t => t.trim()).filter(t => t),
      savedAt: new Date().toISOString()
    };
    
    setRecipes([...recipes, recipe]);
    setManualRecipe({ title: '', ingredients: '', instructions: '', cuisine: '', tags: '' });
    setShowAddRecipe(false);
  };

  const getRecommendations = async () => {
    if (!vibe.trim()) {
      alert('Please describe what kind of meal you want!');
      return;
    }

    setLoading(true);
    setView('recommend');
    
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=AIzaSyBZNKUGhHPOeHUDowMbfaBN7J9JoRuS1sU`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `I want: ${vibe}

My preferences:
- Dietary restrictions: ${preferences.dietary.join(', ') || 'none'}
- Don't like: ${preferences.dislikedIngredients.join(', ') || 'none'}
- Cuisine preferences: ${preferences.cuisinePreferences.join(', ') || 'any'}

My saved recipes (what I actually like):
${recipes.slice(0, 10).map(r => `- ${r.title} (${r.cuisine || 'unknown cuisine'})`).join('\n')}

Recipes I've dismissed before:
${dismissedRecipes.map(r => `- ${r.title}`).join('\n')}

Based on my taste (learned from saved recipes) and what I'm in the mood for, suggest 3-5 recipes. 
- Prioritize recipes similar to what I've saved
- Avoid ingredients I don't like
- Consider my dietary restrictions
- Don't suggest recipes I've dismissed

Return ONLY a JSON array with this structure (no other text, no markdown):
[{
  "title": "recipe name",
  "ingredients": ["ingredient 1", "ingredient 2"],
  "instructions": "step by step instructions",
  "cuisine": "cuisine type",
  "tags": ["tag1", "tag2"],
  "whyRecommended": "1-2 sentence explanation of why this fits what they want"
}]`
            }]
          }]
        })
      });

      const data = await response.json();
      let recommendText = data.candidates[0].content.parts[0].text;
      
      // Clean up the response
      recommendText = recommendText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      const newRecommendations = JSON.parse(recommendText);
      setRecommendations(newRecommendations);
    } catch (error) {
      alert('Failed to get recommendations. Please try again.');
      console.error(error);
    }
    setLoading(false);
  };

  const saveRecommendation = (recipe) => {
    const savedRecipe = {
      ...recipe,
      id: Date.now(),
      savedAt: new Date().toISOString(),
      source: 'recommendation'
    };
    setRecipes([...recipes, savedRecipe]);
    setRecommendations(recommendations.filter(r => r.title !== recipe.title));
  };

  const dismissRecommendation = (recipe) => {
    setDismissedRecipes([...dismissedRecipes, { title: recipe.title, dismissedAt: new Date().toISOString() }]);
    setRecommendations(recommendations.filter(r => r.title !== recipe.title));
  };

  const deleteRecipe = (id) => {
    setRecipes(recipes.filter(r => r.id !== id));
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #fdfbfb 0%, #f7f4ed 100%)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Header */}
      <div style={{
        background: 'white',
        borderBottom: '1px solid #e5e5e5',
        padding: '1rem 2rem',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} onClick={() => setView('home')}>
            <ChefHat size={28} color="#d97706" />
            <h1 style={{ margin: 0, fontSize: '1.5rem', color: '#1f2937' }}>YourRecipes</h1>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              onClick={() => setView('recipes')}
              style={{
                padding: '0.5rem 1rem',
                background: view === 'recipes' ? '#fef3c7' : 'transparent',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: view === 'recipes' ? '600' : '400'
              }}
            >
              My Recipes ({recipes.length})
            </button>
            <button 
              onClick={() => setView('preferences')}
              style={{
                padding: '0.5rem 1rem',
                background: view === 'preferences' ? '#fef3c7' : 'transparent',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: view === 'preferences' ? '600' : '400'
              }}
            >
              Preferences
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
        {/* Home View */}
        {view === 'home' && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
              <h2 style={{ fontSize: '2.5rem', color: '#1f2937', marginBottom: '0.5rem' }}>
                What are you in the mood for?
              </h2>
              <p style={{ color: '#6b7280', fontSize: '1.1rem' }}>
                Describe your vibe and I'll suggest recipes you'll actually love
              </p>
            </div>

            <div style={{ 
              background: 'white', 
              borderRadius: '16px', 
              padding: '2rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
              maxWidth: '600px',
              margin: '0 auto'
            }}>
              <textarea
                value={vibe}
                onChange={(e) => setVibe(e.target.value)}
                placeholder="e.g., 'quick weeknight dinner', 'impressive date night', 'comfort food', 'healthy lunch'..."
                style={{
                  width: '100%',
                  minHeight: '100px',
                  padding: '1rem',
                  border: '2px solid #e5e7eb',
                  borderRadius: '12px',
                  fontSize: '1rem',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                  marginBottom: '1rem'
                }}
              />
              <button
                onClick={getRecommendations}
                disabled={loading || !vibe.trim()}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: loading ? '#9ca3af' : '#d97706',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                <Sparkles size={20} />
                {loading ? 'Finding recipes...' : 'Get Recommendations'}
              </button>
            </div>

            {recipes.length === 0 && (
              <div style={{ 
                textAlign: 'center', 
                marginTop: '3rem',
                padding: '2rem',
                background: 'white',
                borderRadius: '16px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
              }}>
                <p style={{ color: '#6b7280', marginBottom: '1rem' }}>
                  No saved recipes yet! Add some recipes so I can learn your taste.
                </p>
                <button
                  onClick={() => {
                    setView('recipes');
                    setShowAddRecipe(true);
                  }}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Plus size={20} />
                  Add Your First Recipe
                </button>
              </div>
            )}
          </div>
        )}

        {/* Recipes View */}
        {view === 'recipes' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '2rem', color: '#1f2937', margin: 0 }}>My Recipe Collection</h2>
              <button
                onClick={() => setShowAddRecipe(true)}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#10b981',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Plus size={20} />
                Add Recipe
              </button>
            </div>

            {showAddRecipe && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: '1rem'
              }}>
                <div style={{
                  background: 'white',
                  borderRadius: '16px',
                  padding: '2rem',
                  maxWidth: '600px',
                  width: '100%',
                  maxHeight: '90vh',
                  overflow: 'auto'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h3 style={{ margin: 0 }}>Add Recipe</h3>
                    <button onClick={() => setShowAddRecipe(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                      <X size={24} />
                    </button>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Import from URL</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="text"
                        value={newRecipeUrl}
                        onChange={(e) => setNewRecipeUrl(e.target.value)}
                        placeholder="Paste recipe URL..."
                        style={{
                          flex: 1,
                          padding: '0.75rem',
                          border: '2px solid #e5e7eb',
                          borderRadius: '8px',
                          fontSize: '1rem'
                        }}
                      />
                      <button
                        onClick={() => parseRecipeFromUrl(newRecipeUrl)}
                        disabled={loading || !newRecipeUrl.trim()}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: loading ? '#9ca3af' : '#d97706',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: loading ? 'not-allowed' : 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        {loading ? 'Importing...' : 'Import'}
                      </button>
                    </div>
                  </div>

                  <div style={{ textAlign: 'center', margin: '1rem 0', color: '#9ca3af' }}>OR</div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Add Manually</label>
                    <input
                      type="text"
                      value={manualRecipe.title}
                      onChange={(e) => setManualRecipe({ ...manualRecipe, title: e.target.value })}
                      placeholder="Recipe title"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '2px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        marginBottom: '0.75rem'
                      }}
                    />
                    <textarea
                      value={manualRecipe.ingredients}
                      onChange={(e) => setManualRecipe({ ...manualRecipe, ingredients: e.target.value })}
                      placeholder="Ingredients (one per line)"
                      style={{
                        width: '100%',
                        minHeight: '100px',
                        padding: '0.75rem',
                        border: '2px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        marginBottom: '0.75rem',
                        fontFamily: 'inherit',
                        resize: 'vertical'
                      }}
                    />
                    <textarea
                      value={manualRecipe.instructions}
                      onChange={(e) => setManualRecipe({ ...manualRecipe, instructions: e.target.value })}
                      placeholder="Instructions"
                      style={{
                        width: '100%',
                        minHeight: '100px',
                        padding: '0.75rem',
                        border: '2px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        marginBottom: '0.75rem',
                        fontFamily: 'inherit',
                        resize: 'vertical'
                      }}
                    />
                    <input
                      type="text"
                      value={manualRecipe.cuisine}
                      onChange={(e) => setManualRecipe({ ...manualRecipe, cuisine: e.target.value })}
                      placeholder="Cuisine type (e.g., Italian, Thai)"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '2px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        marginBottom: '0.75rem'
                      }}
                    />
                    <input
                      type="text"
                      value={manualRecipe.tags}
                      onChange={(e) => setManualRecipe({ ...manualRecipe, tags: e.target.value })}
                      placeholder="Tags (comma separated: quick, healthy, etc)"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '2px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        marginBottom: '1rem'
                      }}
                    />
                    <button
                      onClick={addManualRecipe}
                      disabled={!manualRecipe.title || !manualRecipe.ingredients || !manualRecipe.instructions}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        background: (!manualRecipe.title || !manualRecipe.ingredients || !manualRecipe.instructions) ? '#9ca3af' : '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: (!manualRecipe.title || !manualRecipe.ingredients || !manualRecipe.instructions) ? 'not-allowed' : 'pointer',
                        fontWeight: '600'
                      }}
                    >
                      Add Recipe
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {recipes.map(recipe => (
                <div key={recipe.id} style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                  position: 'relative'
                }}>
                  <button
                    onClick={() => deleteRecipe(recipe.id)}
                    style={{
                      position: 'absolute',
                      top: '1rem',
                      right: '1rem',
                      background: '#fee2e2',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '0.5rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Trash2 size={16} color="#dc2626" />
                  </button>
                  <h3 style={{ marginTop: 0, marginBottom: '0.5rem', color: '#1f2937', paddingRight: '2rem' }}>{recipe.title}</h3>
                  {recipe.cuisine && (
                    <span style={{
                      display: 'inline-block',
                      padding: '0.25rem 0.75rem',
                      background: '#fef3c7',
                      borderRadius: '12px',
                      fontSize: '0.875rem',
                      marginBottom: '1rem'
                    }}>
                      {recipe.cuisine}
                    </span>
                  )}
                  <div style={{ marginTop: '1rem' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem' }}>Ingredients:</strong>
                    <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#4b5563' }}>
                      {recipe.ingredients.slice(0, 5).map((ing, i) => (
                        <li key={i} style={{ marginBottom: '0.25rem' }}>{ing}</li>
                      ))}
                      {recipe.ingredients.length > 5 && (
                        <li style={{ color: '#9ca3af' }}>...and {recipe.ingredients.length - 5} more</li>
                      )}
                    </ul>
                  </div>
                </div>
              ))}
            </div>

            {recipes.length === 0 && !showAddRecipe && (
              <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#9ca3af' }}>
                <p>No recipes yet. Add your first one to get started!</p>
              </div>
            )}
          </div>
        )}

        {/* Preferences View */}
        {view === 'preferences' && (
          <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '2rem', color: '#1f2937', marginBottom: '2rem' }}>My Preferences</h2>
            
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '2rem',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
              marginBottom: '1.5rem'
            }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                Dietary Restrictions
              </label>
              <input
                type="text"
                value={preferences.dietary.join(', ')}
                onChange={(e) => setPreferences({
                  ...preferences,
                  dietary: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                })}
                placeholder="e.g., vegetarian, gluten-free, dairy-free"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '2px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '1rem'
                }}
              />
            </div>

            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '2rem',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
              marginBottom: '1.5rem'
            }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                Ingredients I Don't Like
              </label>
              <input
                type="text"
                value={preferences.dislikedIngredients.join(', ')}
                onChange={(e) => setPreferences({
                  ...preferences,
                  dislikedIngredients: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                })}
                placeholder="e.g., mushrooms, cilantro, olives"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '2px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '1rem'
                }}
              />
            </div>

            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '2rem',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                Cuisine Preferences
              </label>
              <input
                type="text"
                value={preferences.cuisinePreferences.join(', ')}
                onChange={(e) => setPreferences({
                  ...preferences,
                  cuisinePreferences: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                })}
                placeholder="e.g., Italian, Thai, Mexican"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '2px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '1rem'
                }}
              />
            </div>

            <div style={{
              marginTop: '2rem',
              padding: '1rem',
              background: '#fef3c7',
              borderRadius: '8px',
              fontSize: '0.875rem',
              color: '#92400e'
            }}>
              <strong>Note:</strong> The more recipes you save, the better I get at understanding your taste! 
              I learn from what you save and what you dismiss.
            </div>
          </div>
        )}

        {/* Recommendations View */}
        {view === 'recommend' && (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <button
                onClick={() => setView('home')}
                style={{
                  padding: '0.5rem 1rem',
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  marginBottom: '1rem'
                }}
              >
                ← Back
              </button>
              <h2 style={{ fontSize: '2rem', color: '#1f2937', margin: 0 }}>
                Recommendations for "{vibe}"
              </h2>
            </div>

            {loading && (
              <div style={{ textAlign: 'center', padding: '4rem', color: '#9ca3af' }}>
                <Sparkles size={48} style={{ margin: '0 auto 1rem', animation: 'spin 2s linear infinite' }} />
                <p>Finding perfect recipes for you...</p>
              </div>
            )}

            {!loading && recommendations.length === 0 && (
              <div style={{ textAlign: 'center', padding: '4rem', color: '#9ca3af' }}>
                <p>No recommendations yet. Try searching!</p>
              </div>
            )}

            <div style={{ display: 'grid', gap: '1.5rem' }}>
              {recommendations.map((recipe, idx) => (
                <div key={idx} style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '2rem',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                }}>
                  <div style={{ marginBottom: '1rem' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '0.5rem', color: '#1f2937' }}>{recipe.title}</h3>
                    {recipe.cuisine && (
                      <span style={{
                        display: 'inline-block',
                        padding: '0.25rem 0.75rem',
                        background: '#fef3c7',
                        borderRadius: '12px',
                        fontSize: '0.875rem'
                      }}>
                        {recipe.cuisine}
                      </span>
                    )}
                  </div>

                  {recipe.whyRecommended && (
                    <div style={{
                      padding: '1rem',
                      background: '#f0fdf4',
                      borderRadius: '8px',
                      marginBottom: '1rem',
                      fontSize: '0.9rem',
                      color: '#166534'
                    }}>
                      <strong>Why this recipe: </strong>{recipe.whyRecommended}
                    </div>
                  )}

                  <div style={{ marginBottom: '1rem' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem' }}>Ingredients:</strong>
                    <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#4b5563' }}>
                      {recipe.ingredients.map((ing, i) => (
                        <li key={i} style={{ marginBottom: '0.25rem' }}>{ing}</li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem' }}>Instructions:</strong>
                    <p style={{ margin: 0, color: '#4b5563', whiteSpace: 'pre-line' }}>{recipe.instructions}</p>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                      onClick={() => saveRecommendation(recipe)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <Heart size={18} />
                      Save Recipe
                    </button>
                    <button
                      onClick={() => dismissRecommendation(recipe)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: '#f3f4f6',
                        color: '#6b7280',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: '600'
                      }}
                    >
                      Not for me
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {!loading && recommendations.length > 0 && (
              <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                <button
                  onClick={() => {
                    setVibe('');
                    setView('home');
                  }}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: '#d97706',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Try Another Search
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecipeApp;
