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
 * Randomly select encounter type with weighted probability
 * @returns {string} 'hostile', 'neutral', or 'friendly'
 */
function selectEncounterType() {
    const random = Math.random() * 100;

    if (random < 60) {
        return 'hostile';  // 60% chance
    } else if (random < 85) {
        return 'neutral';  // 25% chance
    } else {
        return 'friendly'; // 15% chance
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

    // Select encounter type with weighted probability
    const encounterType = selectEncounterType();

    // Filter encounters by TYPE, region, and appropriate level
    const validEncounters = encounters.filter(enc =>
        enc.type === encounterType &&
        enc.region === regionId &&
        enc.minPartyLevel <= partyLevel &&
        enc.maxPartyLevel >= partyLevel
    );

    if (validEncounters.length === 0) {
        alert(`No ${encounterType} encounters found for this region and level combination. Try a different region or level.`);
        return;
    }

    // Select random encounter from valid options
    const selectedEncounter = validEncounters[Math.floor(Math.random() * validEncounters.length)];

    // Create encounter object based on type
    if (selectedEncounter.type === 'hostile') {
        // Generate monster counts within defined ranges
        const generatedMonsters = selectedEncounter.monsters.map(monster => ({
            name: monster.name,
            cr: monster.cr,
            count: Math.floor(Math.random() * (monster.count.max - monster.count.min + 1)) + monster.count.min
        }));

        // Calculate difficulty using D&D 5e rules
        const difficulty = calculateEncounterDifficulty(generatedMonsters, partySize, partyLevel);

        // Create hostile encounter object
        currentEncounter = {
            type: 'hostile',
            name: selectedEncounter.name,
            flavorText: selectedEncounter.flavorText,
            monsters: generatedMonsters,
            difficulty: difficulty
        };
    } else {
        // Create friendly or neutral encounter object
        currentEncounter = {
            type: selectedEncounter.type,
            name: selectedEncounter.name,
            flavorText: selectedEncounter.flavorText,
            interactionSuggestions: selectedEncounter.interactionSuggestions
        };
    }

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

    // Set type badge (always shown)
    const typeBadge = document.getElementById('type-badge');
    typeBadge.textContent = currentEncounter.type.toUpperCase();
    typeBadge.className = `type-badge ${currentEncounter.type}`;

    // Set flavor text
    document.getElementById('encounter-flavor').textContent = currentEncounter.flavorText;

    // Get conditional sections
    const monstersSection = document.getElementById('monsters-section');
    const interactionSection = document.getElementById('interaction-section');
    const difficultyBadge = document.getElementById('difficulty-badge');
    const encounterStats = document.getElementById('encounter-stats');

    if (currentEncounter.type === 'hostile') {
        // Show hostile-specific elements
        monstersSection.style.display = 'block';
        difficultyBadge.style.display = 'inline-block';
        encounterStats.style.display = 'grid';
        interactionSection.style.display = 'none';

        // Set difficulty badge
        difficultyBadge.textContent = currentEncounter.difficulty.tier;
        difficultyBadge.className = `difficulty-badge ${currentEncounter.difficulty.tier.toLowerCase()}`;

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
    } else {
        // Show friendly/neutral elements
        monstersSection.style.display = 'none';
        difficultyBadge.style.display = 'none';
        encounterStats.style.display = 'none';
        interactionSection.style.display = 'block';

        // Display interaction suggestions
        const interactionList = document.getElementById('interaction-list');
        interactionList.innerHTML = '';
        currentEncounter.interactionSuggestions.forEach(suggestion => {
            const li = document.createElement('li');
            li.textContent = suggestion;
            interactionList.appendChild(li);
        });
    }

    // Scroll to output section
    outputSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
