// Handle the Get Suggestion button click
const btn = document.getElementById('get-suggestion');
const suggestionsDiv = document.getElementById('suggestions');

btn.addEventListener('click', () => {
    const tone = document.getElementById('tone').value;
    // Placeholder: In the future, fetch from backend
    suggestionsDiv.textContent = `Example suggestion in a ${tone} tone.`;
}); 