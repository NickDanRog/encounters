// D&D Encounter Generator - Main Application Logic

// Application state
let regions = [];
let encounters = [];
let currentEncounter = null;

// Load data on page load
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    initializeEventListeners();
});

/**
 * Load JSON data files
 */
async function loadData() {
    try {
        const [regionsResponse, encountersResponse] = await Promise.all([
            fetch('data/regions.json'),
            fetch('data/encounters.json')
        ]);

        if (!regionsResponse.ok || !encountersResponse.ok) {
            throw new Error('Failed to fetch data files');
        }

        regions = (await regionsResponse.json()).regions;
        encounters = (await encountersResponse.json()).encounters;

        populateRegionSelect();
    } catch (error) {
        console.error('Error loading data:', error);
        alert('Failed to load encounter data. Please make sure the data files are in the correct location and refresh the page.');
    }
}

/**
 * Populate region dropdown with options
 */
function populateRegionSelect() {
    const select = document.getElementById('region-select');
    regions.forEach(region => {
        const option = document.createElement('option');
        option.value = region.id;
        option.textContent = region.name;
        select.appendChild(option);
    });
}

/**
 * Initialize event listeners
 */
function initializeEventListeners() {
    document.getElementById('region-select').addEventListener('change', onRegionChange);
    document.getElementById('generate-btn').addEventListener('click', generateEncounter);
}

/**
 * Handle region selection change
 */
function onRegionChange(event) {
    const regionId = event.target.value;
    const region = regions.find(r => r.id === regionId);
    const descElement = document.getElementById('region-description');

    if (region) {
        descElement.textContent = region.description;
        descElement.style.display = 'block';
    } else {
        descElement.style.display = 'none';
    }
}

/**
 * Main encounter generation function
 */
function generateEncounter() {
    const regionId = document.getElementById('region-select').value;
    const partySize = parseInt(document.getElementById('party-size').value);
    const partyLevel = parseInt(document.getElementById('party-level').value);

    // Validation
    if (!regionId) {
        alert('Please select a region');
        return;
    }

    if (!partySize || partySize < 1 || partySize > 8) {
        alert('Party size must be between 1 and 8');
        return;
    }

    if (!partyLevel || partyLevel < 1 || partyLevel > 20) {
        alert('Party level must be between 1 and 20');
        return;
    }

    // Filter encounters by region and appropriate level
    const validEncounters = encounters.filter(enc =>
        enc.region === regionId &&
        enc.minPartyLevel <= partyLevel &&
        enc.maxPartyLevel >= partyLevel
    );

    if (validEncounters.length === 0) {
        alert('No encounters found for this region and level combination. Try a different region or level.');
        return;
    }

    // Select random encounter from valid options
    const selectedEncounter = validEncounters[Math.floor(Math.random() * validEncounters.length)];

    // Generate monster counts within defined ranges
    const generatedMonsters = selectedEncounter.monsters.map(monster => ({
        name: monster.name,
        cr: monster.cr,
        count: Math.floor(Math.random() * (monster.count.max - monster.count.min + 1)) + monster.count.min
    }));

    // Calculate difficulty using D&D 5e rules
    const difficulty = calculateEncounterDifficulty(generatedMonsters, partySize, partyLevel);

    // Create final encounter object
    currentEncounter = {
        name: selectedEncounter.name,
        flavorText: selectedEncounter.flavorText,
        monsters: generatedMonsters,
        difficulty: difficulty
    };

    // Display the generated encounter
    displayEncounter();
}

/**
 * Display the generated encounter in the UI
 */
function displayEncounter() {
    if (!currentEncounter) return;

    // Show output section
    const outputSection = document.getElementById('output-section');
    outputSection.style.display = 'block';

    // Set encounter name
    document.getElementById('encounter-name').textContent = currentEncounter.name;

    // Set difficulty badge
    const difficultyBadge = document.getElementById('difficulty-badge');
    difficultyBadge.textContent = currentEncounter.difficulty.tier;
    difficultyBadge.className = `difficulty-badge ${currentEncounter.difficulty.tier.toLowerCase()}`;

    // Set flavor text
    document.getElementById('encounter-flavor').textContent = currentEncounter.flavorText;

    // Display monsters
    const monstersList = document.getElementById('monsters-list');
    monstersList.innerHTML = '';
    currentEncounter.monsters.forEach(monster => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${monster.count}x ${monster.name}</strong> <span class="cr-tag">(CR ${monster.cr})</span>`;
        monstersList.appendChild(li);
    });

    // Display XP stats
    document.getElementById('total-xp').textContent = currentEncounter.difficulty.totalXP.toLocaleString();
    document.getElementById('adjusted-xp').textContent = currentEncounter.difficulty.adjustedXP.toLocaleString();

    // Scroll to output section
    outputSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
