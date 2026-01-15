// D&D Encounter Generator - Main Application Logic

// Application state
let regions = [];
let encounters = [];
let monsters = [];
let currentEncounter = null;

// Storage keys
const STORAGE_KEYS = {
    REGIONS: 'dnd_encounter_regions',
    ENCOUNTERS: 'dnd_encounter_encounters',
    MONSTERS: 'dnd_encounter_monsters',
    INITIALIZED: 'dnd_encounter_initialized'
};

// ============================================================================
// LOCALSTORAGE FUNCTIONS
// ============================================================================

/**
 * Check if localStorage is available
 */
function isLocalStorageAvailable() {
    try {
        const test = '__storage_test__';
        localStorage.setItem(test, test);
        localStorage.removeItem(test);
        return true;
    } catch (e) {
        return false;
    }
}

/**
 * Save regions to localStorage
 */
function saveRegions() {
    if (!isLocalStorageAvailable()) {
        console.error('localStorage is not available');
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEYS.REGIONS, JSON.stringify(regions));
        return true;
    } catch (error) {
        console.error('Error saving regions:', error);
        return false;
    }
}

/**
 * Save encounters to localStorage
 */
function saveEncounters() {
    if (!isLocalStorageAvailable()) {
        console.error('localStorage is not available');
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEYS.ENCOUNTERS, JSON.stringify(encounters));
        return true;
    } catch (error) {
        console.error('Error saving encounters:', error);
        return false;
    }
}

/**
 * Save monsters to localStorage
 */
function saveMonsters() {
    if (!isLocalStorageAvailable()) {
        console.error('localStorage is not available');
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEYS.MONSTERS, JSON.stringify(monsters));
        return true;
    } catch (error) {
        console.error('Error saving monsters:', error);
        return false;
    }
}

/**
 * Initialize localStorage from JSON files (first-time setup)
 */
async function initializeFromJSON() {
    try {
        const [regionsResponse, encountersResponse, monstersResponse] = await Promise.all([
            fetch('data/regions.json'),
            fetch('data/encounters.json'),
            fetch('data/monsters.json')
        ]);

        if (!regionsResponse.ok || !encountersResponse.ok || !monstersResponse.ok) {
            throw new Error('Failed to fetch data files');
        }

        const regionsData = await regionsResponse.json();
        const encountersData = await encountersResponse.json();
        const monstersData = await monstersResponse.json();

        regions = regionsData.regions;
        encounters = encountersData.encounters;
        monsters = monstersData.monsters;

        // Save to localStorage
        saveRegions();
        saveEncounters();
        saveMonsters();
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');

        return true;
    } catch (error) {
        console.error('Error initializing from JSON:', error);
        throw error;
    }
}

/**
 * Reset to default data from JSON files
 */
async function resetToDefaults() {
    if (!confirm('This will delete all custom data and reset to default encounters and regions. Are you sure?')) {
        return false;
    }

    try {
        // Clear localStorage
        localStorage.removeItem(STORAGE_KEYS.REGIONS);
        localStorage.removeItem(STORAGE_KEYS.ENCOUNTERS);
        localStorage.removeItem(STORAGE_KEYS.MONSTERS);
        localStorage.removeItem(STORAGE_KEYS.INITIALIZED);

        // Reload from JSON
        await loadData();

        // Refresh UI
        populateRegionSelect();

        // Hide output section if visible
        document.getElementById('output-section').style.display = 'none';

        alert('Data has been reset to defaults successfully!');
        return true;
    } catch (error) {
        console.error('Error resetting to defaults:', error);
        alert('Failed to reset data. Please refresh the page.');
        return false;
    }
}

// Load data on page load
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    initializeEventListeners();
});

/**
 * Load data from localStorage or JSON files
 */
async function loadData() {
    try {
        // Check if localStorage is available
        if (!isLocalStorageAvailable()) {
            throw new Error('localStorage is not available. Please use a modern browser.');
        }

        // Check if data is already in localStorage
        const isInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);

        if (isInitialized) {
            // Load from localStorage
            const regionsData = localStorage.getItem(STORAGE_KEYS.REGIONS);
            const encountersData = localStorage.getItem(STORAGE_KEYS.ENCOUNTERS);
            const monstersData = localStorage.getItem(STORAGE_KEYS.MONSTERS);

            if (regionsData && encountersData && monstersData) {
                regions = JSON.parse(regionsData);
                encounters = JSON.parse(encountersData);
                monsters = JSON.parse(monstersData);
                populateRegionSelect();
                return;
            } else {
                // localStorage is corrupted, reinitialize
                console.warn('localStorage data is corrupted, reinitializing...');
                await initializeFromJSON();
            }
        } else {
            // First time load - initialize from JSON files
            await initializeFromJSON();
        }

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
    // Existing listeners
    document.getElementById('region-select').addEventListener('change', onRegionChange);
    document.getElementById('generate-btn').addEventListener('click', generateEncounter);

    // Management bar buttons
    document.getElementById('create-encounter-btn').addEventListener('click', () => openEncounterForm());
    document.getElementById('create-region-btn').addEventListener('click', () => openRegionForm());
    document.getElementById('edit-encounters-btn').addEventListener('click', openEncounterManagement);
    document.getElementById('edit-regions-btn').addEventListener('click', openRegionManagement);
    document.getElementById('import-export-btn').addEventListener('click', openImportExport);
    document.getElementById('reset-defaults-btn').addEventListener('click', resetToDefaults);

    // Edit current encounter button
    document.getElementById('edit-current-btn').addEventListener('click', editCurrentEncounter);

    // Main modal controls
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-cancel').addEventListener('click', closeModal);
    document.getElementById('modal-save').addEventListener('click', handleModalSave);
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
            closeModal();
        }
    });

    // Confirmation modal controls
    document.getElementById('confirm-close').addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-cancel').addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-ok').addEventListener('click', handleConfirmOk);
    document.getElementById('confirm-overlay').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
            closeConfirmModal();
        }
    });

    // ESC key to close modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (document.getElementById('modal-overlay').classList.contains('active')) {
                closeModal();
            }
            if (document.getElementById('confirm-overlay').classList.contains('active')) {
                closeConfirmModal();
            }
        }
    });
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

            // Create clickable monster name
            const monsterLink = document.createElement('span');
            monsterLink.className = 'monster-name-link';
            monsterLink.textContent = monster.name;
            monsterLink.onclick = () => openMonsterStatBlock(monster.name);

            // Build the list item
            const countText = document.createTextNode(`${monster.count}x `);
            const crTag = document.createElement('span');
            crTag.className = 'cr-tag';
            crTag.textContent = ` (CR ${monster.cr})`;

            const strong = document.createElement('strong');
            strong.appendChild(countText);
            strong.appendChild(monsterLink);

            li.appendChild(strong);
            li.appendChild(crTag);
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

// ============================================================================
// MODAL MANAGEMENT
// ============================================================================

let currentModalCallback = null;
let currentConfirmCallback = null;

/**
 * Open the main modal with custom content
 */
function openModal(title, contentHTML, saveCallback) {
    const overlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const modalFooter = document.getElementById('modal-footer');

    modalTitle.textContent = title;
    modalBody.innerHTML = contentHTML;
    currentModalCallback = saveCallback;

    // Show or hide footer based on whether there's a save callback
    if (saveCallback) {
        modalFooter.style.display = 'flex';
    } else {
        modalFooter.style.display = 'none';
    }

    overlay.classList.add('active');

    // Focus first input
    setTimeout(() => {
        const firstInput = modalBody.querySelector('input, textarea, select');
        if (firstInput) firstInput.focus();
    }, 100);
}

/**
 * Close the main modal
 */
function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('active');
    currentModalCallback = null;

    // Clear any error states
    document.querySelectorAll('.form-group.error').forEach(group => {
        group.classList.remove('error');
    });
}

/**
 * Handle modal save button click
 */
function handleModalSave() {
    if (currentModalCallback) {
        console.log('Calling modal save callback...');
        const result = currentModalCallback();
        console.log('Save callback result:', result);
        // Only close if callback returns true (validation passed)
        if (result !== false) {
            closeModal();
        }
    } else {
        console.error('No modal callback defined!');
    }
}

/**
 * Open confirmation modal
 */
function openConfirmModal(title, message, onConfirm) {
    const overlay = document.getElementById('confirm-overlay');
    const confirmTitle = document.getElementById('confirm-title');
    const confirmMessage = document.getElementById('confirm-message');

    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    currentConfirmCallback = onConfirm;

    overlay.classList.add('active');
}

/**
 * Close confirmation modal
 */
function closeConfirmModal() {
    const overlay = document.getElementById('confirm-overlay');
    overlay.classList.remove('active');
    currentConfirmCallback = null;
}

/**
 * Handle confirm button click
 */
function handleConfirmOk() {
    if (currentConfirmCallback) {
        currentConfirmCallback();
    }
    closeConfirmModal();
}

// ============================================================================
// MONSTER STAT BLOCK FUNCTIONS
// ============================================================================

/**
 * Open monster stat block modal
 */
function openMonsterStatBlock(monsterName) {
    // Look up monster in database
    const monster = monsters.find(m => m.name === monsterName);

    if (!monster) {
        // Monster not found - show "not available" message
        const html = `
            <div class="stat-block-unavailable">
                <p><strong>Stat block not available</strong></p>
                <p>No stat block data found for "${monsterName}".</p>
            </div>
        `;
        openModal(monsterName, html, null);
        return;
    }

    // Build stat block HTML
    const html = buildStatBlockHTML(monster);
    openModal(monster.name, html, null);
}

/**
 * Build D&D 5e stat block HTML
 */
function buildStatBlockHTML(monster) {
    // Helper function to calculate ability modifier
    const getModifier = (score) => {
        const mod = Math.floor((score - 10) / 2);
        return mod >= 0 ? `+${mod}` : `${mod}`;
    };

    // Start building HTML
    let html = '<div class="stat-block">';

    // Header: Size, Type, Alignment
    html += `<div class="stat-block-header">`;
    html += `<em>${monster.size} ${monster.type}${monster.subtype ? ` (${monster.subtype})` : ''}, ${monster.alignment}</em>`;
    html += `</div>`;

    html += `<div class="stat-block-divider"></div>`;

    // Armor Class
    html += `<div class="stat-block-line"><strong>Armor Class</strong> ${monster.armor_class}</div>`;

    // Hit Points
    html += `<div class="stat-block-line"><strong>Hit Points</strong> ${monster.hit_points.average} (${monster.hit_points.formula})</div>`;

    // Speed
    html += `<div class="stat-block-line"><strong>Speed</strong> ${formatSpeed(monster.speed)}</div>`;

    html += `<div class="stat-block-divider"></div>`;

    // Ability Scores
    html += `<table class="stat-block-abilities">`;
    html += `<tr>`;
    html += `<th>STR</th><th>DEX</th><th>CON</th><th>INT</th><th>WIS</th><th>CHA</th>`;
    html += `</tr>`;
    html += `<tr>`;
    html += `<td>${monster.ability_scores.str} (${getModifier(monster.ability_scores.str)})</td>`;
    html += `<td>${monster.ability_scores.dex} (${getModifier(monster.ability_scores.dex)})</td>`;
    html += `<td>${monster.ability_scores.con} (${getModifier(monster.ability_scores.con)})</td>`;
    html += `<td>${monster.ability_scores.int} (${getModifier(monster.ability_scores.int)})</td>`;
    html += `<td>${monster.ability_scores.wis} (${getModifier(monster.ability_scores.wis)})</td>`;
    html += `<td>${monster.ability_scores.cha} (${getModifier(monster.ability_scores.cha)})</td>`;
    html += `</tr>`;
    html += `</table>`;

    html += `<div class="stat-block-divider"></div>`;

    // Saving Throws (optional)
    if (monster.saving_throws && Object.keys(monster.saving_throws).length > 0) {
        const saves = Object.entries(monster.saving_throws)
            .map(([ability, bonus]) => `${ability.toUpperCase()} ${bonus >= 0 ? '+' : ''}${bonus}`)
            .join(', ');
        html += `<div class="stat-block-line"><strong>Saving Throws</strong> ${saves}</div>`;
    }

    // Skills (optional)
    if (monster.skills && Object.keys(monster.skills).length > 0) {
        const skills = Object.entries(monster.skills)
            .map(([skill, bonus]) => `${skill.charAt(0).toUpperCase() + skill.slice(1)} ${bonus >= 0 ? '+' : ''}${bonus}`)
            .join(', ');
        html += `<div class="stat-block-line"><strong>Skills</strong> ${skills}</div>`;
    }

    // Damage Vulnerabilities (optional)
    if (monster.damage_vulnerabilities && monster.damage_vulnerabilities.length > 0) {
        html += `<div class="stat-block-line"><strong>Damage Vulnerabilities</strong> ${monster.damage_vulnerabilities.join(', ')}</div>`;
    }

    // Damage Resistances (optional)
    if (monster.damage_resistances && monster.damage_resistances.length > 0) {
        html += `<div class="stat-block-line"><strong>Damage Resistances</strong> ${monster.damage_resistances.join(', ')}</div>`;
    }

    // Damage Immunities (optional)
    if (monster.damage_immunities && monster.damage_immunities.length > 0) {
        html += `<div class="stat-block-line"><strong>Damage Immunities</strong> ${monster.damage_immunities.join(', ')}</div>`;
    }

    // Condition Immunities (optional)
    if (monster.condition_immunities && monster.condition_immunities.length > 0) {
        html += `<div class="stat-block-line"><strong>Condition Immunities</strong> ${monster.condition_immunities.join(', ')}</div>`;
    }

    // Senses
    if (monster.senses) {
        const senses = [];
        if (monster.senses.blindsight) senses.push(`blindsight ${monster.senses.blindsight} ft.`);
        if (monster.senses.darkvision) senses.push(`darkvision ${monster.senses.darkvision} ft.`);
        if (monster.senses.tremorsense) senses.push(`tremorsense ${monster.senses.tremorsense} ft.`);
        if (monster.senses.truesight) senses.push(`truesight ${monster.senses.truesight} ft.`);
        if (monster.senses.passive_perception) senses.push(`passive Perception ${monster.senses.passive_perception}`);
        html += `<div class="stat-block-line"><strong>Senses</strong> ${senses.join(', ')}</div>`;
    }

    // Languages
    const languages = monster.languages && monster.languages.length > 0
        ? monster.languages.join(', ')
        : '—';
    html += `<div class="stat-block-line"><strong>Languages</strong> ${languages}</div>`;

    // Challenge Rating
    html += `<div class="stat-block-line"><strong>Challenge</strong> ${monster.challenge_rating} (${monster.experience_points.toLocaleString()} XP)</div>`;

    html += `<div class="stat-block-divider"></div>`;

    // Special Traits (optional)
    if (monster.special_traits && monster.special_traits.length > 0) {
        monster.special_traits.forEach(trait => {
            html += `<div class="stat-block-trait">`;
            html += `<strong>${trait.name}.</strong> ${trait.description}`;
            html += `</div>`;
        });
        html += `<div class="stat-block-divider"></div>`;
    }

    // Actions
    if (monster.actions && monster.actions.length > 0) {
        html += `<div class="stat-block-section-title">Actions</div>`;
        monster.actions.forEach(action => {
            html += `<div class="stat-block-trait">`;
            html += `<strong>${action.name}.</strong> ${action.description}`;
            html += `</div>`;
        });
    }

    // Reactions (optional)
    if (monster.reactions && monster.reactions.length > 0) {
        html += `<div class="stat-block-divider"></div>`;
        html += `<div class="stat-block-section-title">Reactions</div>`;
        monster.reactions.forEach(reaction => {
            html += `<div class="stat-block-trait">`;
            html += `<strong>${reaction.name}.</strong> ${reaction.description}`;
            html += `</div>`;
        });
    }

    // Legendary Actions (optional)
    if (monster.legendary_actions && monster.legendary_actions.actions.length > 0) {
        html += `<div class="stat-block-divider"></div>`;
        html += `<div class="stat-block-section-title">Legendary Actions</div>`;
        if (monster.legendary_actions.description) {
            html += `<div class="stat-block-trait">${monster.legendary_actions.description}</div>`;
        }
        monster.legendary_actions.actions.forEach(action => {
            html += `<div class="stat-block-trait">`;
            html += `<strong>${action.name}.</strong> ${action.description}`;
            html += `</div>`;
        });
    }

    html += `</div>`; // Close stat-block

    return html;
}

/**
 * Format speed object into readable string
 */
function formatSpeed(speed) {
    const parts = [];
    if (speed.walk) parts.push(`${speed.walk} ft.`);
    if (speed.fly) parts.push(`fly ${speed.fly} ft.`);
    if (speed.swim) parts.push(`swim ${speed.swim} ft.`);
    if (speed.climb) parts.push(`climb ${speed.climb} ft.`);
    if (speed.burrow) parts.push(`burrow ${speed.burrow} ft.`);
    return parts.join(', ');
}

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validate region data
 */
function validateRegion(regionData, isEdit = false) {
    const errors = {};

    // ID validation
    if (!regionData.id || regionData.id.trim() === '') {
        errors.id = 'ID is required';
    } else if (!/^[a-z0-9_]+$/.test(regionData.id)) {
        errors.id = 'ID must contain only lowercase letters, numbers, and underscores';
    } else if (!isEdit && regions.find(r => r.id === regionData.id)) {
        errors.id = 'ID already exists';
    }

    // Name validation
    if (!regionData.name || regionData.name.trim() === '') {
        errors.name = 'Name is required';
    } else if (regionData.name.length < 2 || regionData.name.length > 100) {
        errors.name = 'Name must be between 2 and 100 characters';
    }

    // Description validation
    if (!regionData.description || regionData.description.trim() === '') {
        errors.description = 'Description is required';
    } else if (regionData.description.length < 10 || regionData.description.length > 500) {
        errors.description = 'Description must be between 10 and 500 characters';
    }

    return errors;
}

/**
 * Validate encounter data
 */
function validateEncounter(encounterData, isEdit = false) {
    const errors = {};

    // ID validation
    if (!encounterData.id || encounterData.id.trim() === '') {
        errors.id = 'ID is required';
    } else if (!isEdit && encounters.find(e => e.id === encounterData.id)) {
        errors.id = 'ID already exists';
    }

    // Name validation
    if (!encounterData.name || encounterData.name.trim() === '') {
        errors.name = 'Name is required';
    } else if (encounterData.name.length < 2 || encounterData.name.length > 100) {
        errors.name = 'Name must be between 2 and 100 characters';
    }

    // Type validation
    if (!encounterData.type || !['hostile', 'neutral', 'friendly'].includes(encounterData.type)) {
        errors.type = 'Valid encounter type is required';
    }

    // Region validation
    if (!encounterData.region || !regions.find(r => r.id === encounterData.region)) {
        errors.region = 'Valid region is required';
    }

    // Party level validation
    if (!encounterData.minPartyLevel || encounterData.minPartyLevel < 1 || encounterData.minPartyLevel > 20) {
        errors.minPartyLevel = 'Min party level must be between 1 and 20';
    }
    if (!encounterData.maxPartyLevel || encounterData.maxPartyLevel < 1 || encounterData.maxPartyLevel > 20) {
        errors.maxPartyLevel = 'Max party level must be between 1 and 20';
    }
    if (encounterData.minPartyLevel && encounterData.maxPartyLevel && encounterData.minPartyLevel > encounterData.maxPartyLevel) {
        errors.maxPartyLevel = 'Max party level must be greater than or equal to min party level';
    }

    // Flavor text validation
    if (!encounterData.flavorText || encounterData.flavorText.trim() === '') {
        errors.flavorText = 'Flavor text is required';
    } else if (encounterData.flavorText.length < 10) {
        errors.flavorText = 'Flavor text must be at least 10 characters';
    }

    // Type-specific validation
    if (encounterData.type === 'hostile') {
        if (!encounterData.monsters || encounterData.monsters.length === 0) {
            errors.monsters = 'At least one monster is required for hostile encounters';
        } else {
            encounterData.monsters.forEach((monster, index) => {
                if (!monster.name || monster.name.trim() === '') {
                    errors[`monster_${index}_name`] = 'Monster name is required';
                }
                if (monster.cr === undefined || monster.cr === null) {
                    errors[`monster_${index}_cr`] = 'Monster CR is required';
                }
                if (!monster.count || !monster.count.min || !monster.count.max) {
                    errors[`monster_${index}_count`] = 'Monster count min and max are required';
                } else if (monster.count.min > monster.count.max) {
                    errors[`monster_${index}_count`] = 'Min count must be less than or equal to max count';
                }
            });
        }
    } else {
        // Friendly or neutral
        if (!encounterData.interactionSuggestions || encounterData.interactionSuggestions.length === 0) {
            errors.interactionSuggestions = 'At least one interaction suggestion is required';
        } else {
            encounterData.interactionSuggestions.forEach((suggestion, index) => {
                if (!suggestion || suggestion.trim() === '') {
                    errors[`interaction_${index}`] = 'Interaction suggestion cannot be empty';
                }
            });
        }
    }

    return errors;
}

/**
 * Display validation errors in form
 */
function displayFormErrors(errors) {
    // Clear all previous errors
    document.querySelectorAll('.form-group.error').forEach(group => {
        group.classList.remove('error');
    });

    // Display new errors
    Object.keys(errors).forEach(fieldName => {
        const formGroup = document.querySelector(`[data-field="${fieldName}"]`);
        if (formGroup) {
            formGroup.classList.add('error');
            const errorElement = formGroup.querySelector('.form-error');
            if (errorElement) {
                errorElement.textContent = errors[fieldName];
            }
        }
    });

    return Object.keys(errors).length > 0;
}

// ============================================================================
// FORM BUILDERS
// ============================================================================

/**
 * Build region form HTML
 */
function buildRegionForm(regionData = null) {
    const isEdit = regionData !== null;
    const region = regionData || { id: '', name: '', description: '', encounterTypes: [] };

    return `
        <div class="form-group" data-field="id">
            <label for="form-region-id">ID ${isEdit ? '(read-only)' : ''}</label>
            <input type="text" id="form-region-id" value="${region.id}" ${isEdit ? 'readonly' : ''} placeholder="e.g., mystic_forest">
            <div class="form-help">Lowercase letters, numbers, and underscores only</div>
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="name">
            <label for="form-region-name">Name</label>
            <input type="text" id="form-region-name" value="${region.name}" placeholder="e.g., Mystic Forest">
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="description">
            <label for="form-region-description">Description</label>
            <textarea id="form-region-description" placeholder="Enter a detailed description of the region...">${region.description}</textarea>
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="encounterTypes">
            <label>Encounter Types (optional)</label>
            <input type="text" id="form-region-encounter-types" value="${(region.encounterTypes || []).join(', ')}" placeholder="e.g., beasts, fey, undead">
            <div class="form-help">Comma-separated tags for categorization</div>
            <div class="form-error"></div>
        </div>
    `;
}

/**
 * Build encounter form HTML
 */
function buildEncounterForm(encounterData = null) {
    const isEdit = encounterData !== null;
    const encounter = encounterData || {
        id: '',
        name: '',
        type: 'hostile',
        region: '',
        minPartyLevel: 1,
        maxPartyLevel: 5,
        flavorText: '',
        tags: [],
        monsters: [{ name: '', cr: 1, count: { min: 1, max: 1 } }],
        interactionSuggestions: ['']
    };

    // Build region options
    const regionOptions = regions.map(r =>
        `<option value="${r.id}" ${r.id === encounter.region ? 'selected' : ''}>${r.name}</option>`
    ).join('');

    // CR options
    const crValues = [0, 0.125, 0.25, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];

    let formHTML = `
        <div class="form-group" data-field="id">
            <label for="form-encounter-id">ID ${isEdit ? '(read-only)' : ''}</label>
            <input type="text" id="form-encounter-id" value="${encounter.id}" ${isEdit ? 'readonly' : ''} placeholder="e.g., enc_goblin_ambush">
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="name">
            <label for="form-encounter-name">Name</label>
            <input type="text" id="form-encounter-name" value="${encounter.name}" placeholder="e.g., Goblin Ambush">
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="type">
            <label>Encounter Type</label>
            <div class="radio-group">
                <label>
                    <input type="radio" name="form-encounter-type" value="hostile" ${encounter.type === 'hostile' ? 'checked' : ''} onchange="updateEncounterFormType('hostile')">
                    Hostile (Combat)
                </label>
                <label>
                    <input type="radio" name="form-encounter-type" value="neutral" ${encounter.type === 'neutral' ? 'checked' : ''} onchange="updateEncounterFormType('neutral')">
                    Neutral
                </label>
                <label>
                    <input type="radio" name="form-encounter-type" value="friendly" ${encounter.type === 'friendly' ? 'checked' : ''} onchange="updateEncounterFormType('friendly')">
                    Friendly
                </label>
            </div>
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="region">
            <label for="form-encounter-region">Region</label>
            <select id="form-encounter-region">
                <option value="">-- Select Region --</option>
                ${regionOptions}
            </select>
            <div class="form-error"></div>
        </div>

        <div class="form-row">
            <div class="form-group" data-field="minPartyLevel">
                <label for="form-encounter-min-level">Min Party Level</label>
                <input type="number" id="form-encounter-min-level" min="1" max="20" value="${encounter.minPartyLevel}">
                <div class="form-error"></div>
            </div>

            <div class="form-group" data-field="maxPartyLevel">
                <label for="form-encounter-max-level">Max Party Level</label>
                <input type="number" id="form-encounter-max-level" min="1" max="20" value="${encounter.maxPartyLevel}">
                <div class="form-error"></div>
            </div>
        </div>

        <div class="form-group" data-field="flavorText">
            <label for="form-encounter-flavor">Flavor Text</label>
            <textarea id="form-encounter-flavor" placeholder="Describe how this encounter unfolds...">${encounter.flavorText}</textarea>
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="tags">
            <label for="form-encounter-tags">Tags (optional)</label>
            <input type="text" id="form-encounter-tags" value="${(encounter.tags || []).join(', ')}" placeholder="e.g., goblins, ambush, common">
            <div class="form-help">Comma-separated tags for categorization</div>
            <div class="form-error"></div>
        </div>

        <!-- Hostile-specific fields -->
        <div id="hostile-fields" style="display: ${encounter.type === 'hostile' ? 'block' : 'none'};">
            <h3>Monsters</h3>
            <div id="monsters-container">
    `;

    // Add monster fields for hostile encounters
    if (encounter.type === 'hostile') {
        encounter.monsters.forEach((monster, index) => {
            const crOptions = crValues.map(cr =>
                `<option value="${cr}" ${cr === monster.cr ? 'selected' : ''}>${cr}</option>`
            ).join('');

            formHTML += `
                <div class="array-field" data-monster-index="${index}">
                    <div class="array-field-header">
                        <h4>Monster ${index + 1}</h4>
                        <button type="button" class="btn-remove" onclick="removeMonster(${index})">Remove</button>
                    </div>
                    <div class="form-group" data-field="monster_${index}_name">
                        <label>Monster Name</label>
                        <input type="text" class="monster-name" value="${monster.name}" placeholder="e.g., Goblin">
                        <div class="form-error"></div>
                    </div>
                    <div class="form-row-3">
                        <div class="form-group" data-field="monster_${index}_cr">
                            <label>CR</label>
                            <select class="monster-cr">
                                ${crOptions}
                            </select>
                            <div class="form-error"></div>
                        </div>
                        <div class="form-group" data-field="monster_${index}_count">
                            <label>Min Count</label>
                            <input type="number" class="monster-min" min="1" value="${monster.count.min}">
                            <div class="form-error"></div>
                        </div>
                        <div class="form-group">
                            <label>Max Count</label>
                            <input type="number" class="monster-max" min="1" value="${monster.count.max}">
                        </div>
                    </div>
                </div>
            `;
        });
    }

    formHTML += `
            </div>
            <button type="button" class="btn-add" onclick="addMonster()">+ Add Monster</button>
        </div>

        <!-- Friendly/Neutral-specific fields -->
        <div id="interaction-fields" style="display: ${encounter.type !== 'hostile' ? 'block' : 'none'};">
            <h3>Interaction Suggestions</h3>
            <div id="interactions-container">
    `;

    // Add interaction fields for friendly/neutral encounters
    if (encounter.type !== 'hostile') {
        encounter.interactionSuggestions.forEach((suggestion, index) => {
            formHTML += `
                <div class="array-field" data-interaction-index="${index}">
                    <div class="array-field-header">
                        <h4>Suggestion ${index + 1}</h4>
                        <button type="button" class="btn-remove" onclick="removeInteraction(${index})">Remove</button>
                    </div>
                    <div class="form-group" data-field="interaction_${index}">
                        <textarea class="interaction-text" placeholder="Enter an interaction suggestion...">${suggestion}</textarea>
                        <div class="form-error"></div>
                    </div>
                </div>
            `;
        });
    }

    formHTML += `
            </div>
            <button type="button" class="btn-add" onclick="addInteraction()">+ Add Interaction</button>
        </div>
    `;

    return formHTML;
}

/**
 * Update encounter form when type changes
 */
function updateEncounterFormType(newType) {
    const hostileFields = document.getElementById('hostile-fields');
    const interactionFields = document.getElementById('interaction-fields');

    if (newType === 'hostile') {
        hostileFields.style.display = 'block';
        interactionFields.style.display = 'none';
    } else {
        hostileFields.style.display = 'none';
        interactionFields.style.display = 'block';
    }
}

/**
 * Add a new monster field
 */
function addMonster() {
    const container = document.getElementById('monsters-container');
    const index = container.children.length;
    const crValues = [0, 0.125, 0.25, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
    const crOptions = crValues.map(cr => `<option value="${cr}">${cr}</option>`).join('');

    const monsterHTML = `
        <div class="array-field" data-monster-index="${index}">
            <div class="array-field-header">
                <h4>Monster ${index + 1}</h4>
                <button type="button" class="btn-remove" onclick="removeMonster(${index})">Remove</button>
            </div>
            <div class="form-group" data-field="monster_${index}_name">
                <label>Monster Name</label>
                <input type="text" class="monster-name" placeholder="e.g., Goblin">
                <div class="form-error"></div>
            </div>
            <div class="form-row-3">
                <div class="form-group" data-field="monster_${index}_cr">
                    <label>CR</label>
                    <select class="monster-cr">
                        ${crOptions}
                    </select>
                    <div class="form-error"></div>
                </div>
                <div class="form-group" data-field="monster_${index}_count">
                    <label>Min Count</label>
                    <input type="number" class="monster-min" min="1" value="1">
                    <div class="form-error"></div>
                </div>
                <div class="form-group">
                    <label>Max Count</label>
                    <input type="number" class="monster-max" min="1" value="1">
                </div>
            </div>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', monsterHTML);
}

/**
 * Remove a monster field
 */
function removeMonster(index) {
    const monster = document.querySelector(`[data-monster-index="${index}"]`);
    if (monster) {
        monster.remove();
        // Renumber remaining monsters
        document.querySelectorAll('#monsters-container .array-field').forEach((field, newIndex) => {
            field.querySelector('h4').textContent = `Monster ${newIndex + 1}`;
        });
    }
}

/**
 * Add a new interaction field
 */
function addInteraction() {
    const container = document.getElementById('interactions-container');
    const index = container.children.length;

    const interactionHTML = `
        <div class="array-field" data-interaction-index="${index}">
            <div class="array-field-header">
                <h4>Suggestion ${index + 1}</h4>
                <button type="button" class="btn-remove" onclick="removeInteraction(${index})">Remove</button>
            </div>
            <div class="form-group" data-field="interaction_${index}">
                <textarea class="interaction-text" placeholder="Enter an interaction suggestion..."></textarea>
                <div class="form-error"></div>
            </div>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', interactionHTML);
}

/**
 * Remove an interaction field
 */
function removeInteraction(index) {
    const interaction = document.querySelector(`[data-interaction-index="${index}"]`);
    if (interaction) {
        interaction.remove();
        // Renumber remaining interactions
        document.querySelectorAll('#interactions-container .array-field').forEach((field, newIndex) => {
            field.querySelector('h4').textContent = `Suggestion ${newIndex + 1}`;
        });
    }
}

// ============================================================================
// CRUD OPERATIONS - REGIONS
// ============================================================================

/**
 * Open region form for creating or editing
 */
function openRegionForm(regionData = null) {
    const isEdit = regionData !== null;
    const title = isEdit ? 'Edit Region' : 'Create New Region';
    const formHTML = buildRegionForm(regionData);

    openModal(title, formHTML, () => {
        return saveRegionFromForm(isEdit, regionData ? regionData.id : null);
    });
}

/**
 * Save region from form data
 */
function saveRegionFromForm(isEdit, originalId) {
    console.log('saveRegionFromForm called:', { isEdit, originalId });

    // Collect form data with error checking
    const idElement = document.getElementById('form-region-id');
    const nameElement = document.getElementById('form-region-name');
    const descriptionElement = document.getElementById('form-region-description');
    const encounterTypesElement = document.getElementById('form-region-encounter-types');

    console.log('Form elements found:', {
        id: !!idElement,
        name: !!nameElement,
        description: !!descriptionElement,
        encounterTypes: !!encounterTypesElement
    });

    if (!idElement || !nameElement || !descriptionElement || !encounterTypesElement) {
        console.error('Missing form elements!');
        alert('Error: Form elements not found. Please close and reopen the form.');
        return false;
    }

    console.log('Element details:', {
        idElement: idElement,
        nameElement: nameElement,
        descriptionElement: descriptionElement,
        encounterTypesElement: encounterTypesElement
    });

    console.log('Element values:', {
        id: idElement.value,
        name: nameElement.value,
        description: descriptionElement.value,
        encounterTypes: encounterTypesElement.value
    });

    console.log('Description element tagName:', descriptionElement.tagName);
    console.log('Description element type:', descriptionElement.type);

    const regionData = {
        id: (idElement.value || '').trim(),
        name: (nameElement.value || '').trim(),
        description: (descriptionElement.value || '').trim(),
        encounterTypes: (encounterTypesElement.value || '')
            .split(',')
            .map(t => t.trim())
            .filter(t => t !== '')
    };

    console.log('Collected region data:', regionData);

    // Validate
    const errors = validateRegion(regionData, isEdit);
    console.log('Validation errors:', errors);

    if (displayFormErrors(errors)) {
        console.log('Validation failed, not saving');
        return false; // Don't close modal
    }

    if (isEdit) {
        // Update existing region
        const index = regions.findIndex(r => r.id === originalId);
        if (index !== -1) {
            regions[index] = regionData;
        }
    } else {
        // Add new region
        regions.push(regionData);
    }

    // Save to localStorage
    saveRegions();

    // Refresh region dropdown
    populateRegionSelect();

    console.log('Region saved successfully! Total regions:', regions.length);
    alert(isEdit ? 'Region updated successfully!' : 'Region created successfully!');
    return true; // Close modal
}

/**
 * Open region management view
 */
function openRegionManagement() {
    let tableHTML = `
        <div class="search-box">
            <input type="text" id="region-search" placeholder="Search regions..." onkeyup="filterRegionTable()">
        </div>
        <table class="management-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody id="region-table-body">
    `;

    regions.forEach(region => {
        const shortDesc = region.description.length > 60
            ? region.description.substring(0, 60) + '...'
            : region.description;

        tableHTML += `
            <tr data-region-id="${region.id}">
                <td>${region.id}</td>
                <td>${region.name}</td>
                <td>${shortDesc}</td>
                <td class="actions">
                    <button class="btn-icon" onclick="editRegion('${region.id}')" title="Edit">✏️</button>
                    <button class="btn-icon delete" onclick="deleteRegion('${region.id}')" title="Delete">🗑️</button>
                </td>
            </tr>
        `;
    });

    tableHTML += `
            </tbody>
        </table>
    `;

    // Open modal without save button
    openModal('Manage Regions', tableHTML, null);
}

/**
 * Filter region table based on search
 */
function filterRegionTable() {
    const searchTerm = document.getElementById('region-search').value.toLowerCase();
    const rows = document.querySelectorAll('#region-table-body tr');

    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

/**
 * Edit a region
 */
function editRegion(regionId) {
    const region = regions.find(r => r.id === regionId);
    if (region) {
        closeModal(); // Close management view
        setTimeout(() => openRegionForm(region), 300);
    }
}

/**
 * Delete a region
 */
function deleteRegion(regionId) {
    // Check if any encounters reference this region
    const referencingEncounters = encounters.filter(e => e.region === regionId);

    if (referencingEncounters.length > 0) {
        alert(`Cannot delete region: ${referencingEncounters.length} encounter(s) reference this region. Delete those encounters first.`);
        return;
    }

    const region = regions.find(r => r.id === regionId);
    if (!region) return;

    openConfirmModal(
        'Delete Region',
        `Are you sure you want to delete "${region.name}"? This action cannot be undone.`,
        () => {
            const index = regions.findIndex(r => r.id === regionId);
            if (index !== -1) {
                regions.splice(index, 1);
                saveRegions();
                populateRegionSelect();

                // Refresh the table
                closeModal();
                setTimeout(() => openRegionManagement(), 300);
            }
        }
    );
}

// ============================================================================
// CRUD OPERATIONS - ENCOUNTERS
// ============================================================================

/**
 * Open encounter form for creating or editing
 */
function openEncounterForm(encounterData = null) {
    const isEdit = encounterData !== null;
    const title = isEdit ? 'Edit Encounter' : 'Create New Encounter';
    const formHTML = buildEncounterForm(encounterData);

    openModal(title, formHTML, () => {
        return saveEncounterFromForm(isEdit, encounterData ? encounterData.id : null);
    });
}

/**
 * Save encounter from form data
 */
function saveEncounterFromForm(isEdit, originalId) {
    console.log('saveEncounterFromForm called:', { isEdit, originalId });

    // Collect form data with error checking
    const typeRadio = document.querySelector('input[name="form-encounter-type"]:checked');
    const idElement = document.getElementById('form-encounter-id');
    const nameElement = document.getElementById('form-encounter-name');
    const regionElement = document.getElementById('form-encounter-region');
    const minLevelElement = document.getElementById('form-encounter-min-level');
    const maxLevelElement = document.getElementById('form-encounter-max-level');
    const flavorElement = document.getElementById('form-encounter-flavor');
    const tagsElement = document.getElementById('form-encounter-tags');

    console.log('Form elements found:', {
        typeRadio: !!typeRadio,
        id: !!idElement,
        name: !!nameElement,
        region: !!regionElement,
        minLevel: !!minLevelElement,
        maxLevel: !!maxLevelElement,
        flavor: !!flavorElement,
        tags: !!tagsElement
    });

    if (!typeRadio || !idElement || !nameElement || !regionElement || !minLevelElement || !maxLevelElement || !flavorElement || !tagsElement) {
        console.error('Missing form elements!');
        alert('Error: Form elements not found. Please close and reopen the form.');
        return false;
    }

    console.log('Element values:', {
        type: typeRadio.value,
        id: idElement.value,
        name: nameElement.value,
        region: regionElement.value,
        minLevel: minLevelElement.value,
        maxLevel: maxLevelElement.value,
        flavor: flavorElement.value,
        tags: tagsElement.value
    });

    const encounterType = typeRadio.value;

    const encounterData = {
        id: (idElement.value || '').trim(),
        name: (nameElement.value || '').trim(),
        type: encounterType,
        region: regionElement.value || '',
        minPartyLevel: parseInt(minLevelElement.value) || 1,
        maxPartyLevel: parseInt(maxLevelElement.value) || 20,
        flavorText: (flavorElement.value || '').trim(),
        tags: (tagsElement.value || '')
            .split(',')
            .map(t => t.trim())
            .filter(t => t !== '')
    };

    console.log('Collected encounter data:', encounterData);

    // Add type-specific data
    if (encounterType === 'hostile') {
        encounterData.monsters = [];
        document.querySelectorAll('#monsters-container .array-field').forEach(field => {
            const monster = {
                name: field.querySelector('.monster-name').value.trim(),
                cr: parseFloat(field.querySelector('.monster-cr').value),
                count: {
                    min: parseInt(field.querySelector('.monster-min').value),
                    max: parseInt(field.querySelector('.monster-max').value)
                }
            };
            encounterData.monsters.push(monster);
        });
    } else {
        encounterData.interactionSuggestions = [];
        document.querySelectorAll('#interactions-container .array-field').forEach(field => {
            const suggestion = field.querySelector('.interaction-text').value.trim();
            if (suggestion) {
                encounterData.interactionSuggestions.push(suggestion);
            }
        });
    }

    // Validate
    const errors = validateEncounter(encounterData, isEdit);
    if (displayFormErrors(errors)) {
        return false; // Don't close modal
    }

    if (isEdit) {
        // Update existing encounter
        const index = encounters.findIndex(e => e.id === originalId);
        if (index !== -1) {
            encounters[index] = encounterData;
        }
    } else {
        // Add new encounter
        encounters.push(encounterData);
    }

    // Save to localStorage
    saveEncounters();

    alert(isEdit ? 'Encounter updated successfully!' : 'Encounter created successfully!');
    return true; // Close modal
}

/**
 * Open encounter management view
 */
function openEncounterManagement() {
    let tableHTML = `
        <div class="search-box">
            <input type="text" id="encounter-search" placeholder="Search encounters..." onkeyup="filterEncounterTable()">
        </div>
        <table class="management-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Region</th>
                    <th>Level</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody id="encounter-table-body">
    `;

    encounters.forEach(encounter => {
        const region = regions.find(r => r.id === encounter.region);
        const regionName = region ? region.name : encounter.region;

        tableHTML += `
            <tr data-encounter-id="${encounter.id}">
                <td>${encounter.id}</td>
                <td>${encounter.name}</td>
                <td><span class="type-badge ${encounter.type}">${encounter.type.toUpperCase()}</span></td>
                <td>${regionName}</td>
                <td>${encounter.minPartyLevel}-${encounter.maxPartyLevel}</td>
                <td class="actions">
                    <button class="btn-icon" onclick="editEncounter('${encounter.id}')" title="Edit">✏️</button>
                    <button class="btn-icon delete" onclick="deleteEncounter('${encounter.id}')" title="Delete">🗑️</button>
                </td>
            </tr>
        `;
    });

    tableHTML += `
            </tbody>
        </table>
    `;

    // Open modal without save button
    openModal('Manage Encounters', tableHTML, null);
}

/**
 * Filter encounter table based on search
 */
function filterEncounterTable() {
    const searchTerm = document.getElementById('encounter-search').value.toLowerCase();
    const rows = document.querySelectorAll('#encounter-table-body tr');

    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

/**
 * Edit an encounter
 */
function editEncounter(encounterId) {
    const encounter = encounters.find(e => e.id === encounterId);
    if (encounter) {
        closeModal(); // Close management view
        setTimeout(() => openEncounterForm(encounter), 300);
    }
}

/**
 * Edit the currently displayed encounter
 */
function editCurrentEncounter() {
    if (!currentEncounter) return;

    // Find the full encounter data by name
    const encounter = encounters.find(e => e.name === currentEncounter.name);
    if (encounter) {
        openEncounterForm(encounter);
    }
}

/**
 * Delete an encounter
 */
function deleteEncounter(encounterId) {
    const encounter = encounters.find(e => e.id === encounterId);
    if (!encounter) return;

    openConfirmModal(
        'Delete Encounter',
        `Are you sure you want to delete "${encounter.name}"? This action cannot be undone.`,
        () => {
            const index = encounters.findIndex(e => e.id === encounterId);
            if (index !== -1) {
                encounters.splice(index, 1);
                saveEncounters();

                // Refresh the table
                closeModal();
                setTimeout(() => openEncounterManagement(), 300);
            }
        }
    );
}

// ============================================================================
// IMPORT/EXPORT
// ============================================================================

/**
 * Open import/export interface
 */
function openImportExport() {
    const html = `
        <div class="import-export-container">
            <div class="import-export-section">
                <h3>Export Data</h3>
                <p>Download your current regions and encounters as a JSON file.</p>
                <button class="btn btn-primary" onclick="exportData()">Download JSON</button>
            </div>

            <div class="import-export-section">
                <h3>Import Data</h3>
                <p>Upload a JSON file to import regions and encounters.</p>
                <div class="file-input-wrapper">
                    <div class="file-input-label">Choose File</div>
                    <input type="file" id="import-file" accept=".json" onchange="handleImportFile()">
                </div>
                <div id="import-filename" style="margin-top: 10px; color: #666;"></div>
                <div style="margin-top: 15px;">
                    <label style="display: flex; align-items: center; gap: 10px;">
                        <input type="radio" name="import-mode" value="merge" checked>
                        <span>Merge (add new items, update existing by ID)</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 10px; margin-top: 8px;">
                        <input type="radio" name="import-mode" value="replace">
                        <span>Replace (delete all existing data first)</span>
                    </label>
                </div>
                <button class="btn btn-primary" id="import-btn" onclick="executeImport()" disabled style="margin-top: 15px;">Import Data</button>
                <div id="import-status" class="status-message"></div>
            </div>
        </div>
    `;

    openModal('Import / Export Data', html, null);
}

let importFileData = null;

/**
 * Handle file selection
 */
function handleImportFile() {
    const fileInput = document.getElementById('import-file');
    const fileNameDisplay = document.getElementById('import-filename');
    const importBtn = document.getElementById('import-btn');
    const statusMsg = document.getElementById('import-status');

    if (fileInput.files.length === 0) {
        return;
    }

    const file = fileInput.files[0];
    fileNameDisplay.textContent = `Selected: ${file.name}`;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            importFileData = JSON.parse(e.target.result);

            // Basic validation
            if (!importFileData.regions || !importFileData.encounters) {
                throw new Error('Invalid file format: must contain "regions" and "encounters" arrays');
            }

            importBtn.disabled = false;
            statusMsg.textContent = `File loaded successfully: ${importFileData.regions.length} regions, ${importFileData.encounters.length} encounters`;
            statusMsg.className = 'status-message success active';
        } catch (error) {
            importFileData = null;
            importBtn.disabled = true;
            statusMsg.textContent = `Error reading file: ${error.message}`;
            statusMsg.className = 'status-message error active';
        }
    };

    reader.readAsText(file);
}

/**
 * Execute the import
 */
function executeImport() {
    if (!importFileData) return;

    const mode = document.querySelector('input[name="import-mode"]:checked').value;
    const statusMsg = document.getElementById('import-status');

    try {
        if (mode === 'replace') {
            // Replace mode - clear everything
            if (!confirm('This will DELETE ALL existing data and replace it with the imported data. Are you sure?')) {
                return;
            }
            regions = importFileData.regions;
            encounters = importFileData.encounters;
        } else {
            // Merge mode - add new, update existing
            importFileData.regions.forEach(importedRegion => {
                const existingIndex = regions.findIndex(r => r.id === importedRegion.id);
                if (existingIndex !== -1) {
                    regions[existingIndex] = importedRegion;
                } else {
                    regions.push(importedRegion);
                }
            });

            importFileData.encounters.forEach(importedEncounter => {
                const existingIndex = encounters.findIndex(e => e.id === importedEncounter.id);
                if (existingIndex !== -1) {
                    encounters[existingIndex] = importedEncounter;
                } else {
                    encounters.push(importedEncounter);
                }
            });
        }

        // Save to localStorage
        saveRegions();
        saveEncounters();

        // Refresh UI
        populateRegionSelect();

        statusMsg.textContent = `Import successful! ${regions.length} regions and ${encounters.length} encounters now in database.`;
        statusMsg.className = 'status-message success active';

        // Reset file input
        importFileData = null;
        document.getElementById('import-btn').disabled = true;

    } catch (error) {
        statusMsg.textContent = `Import failed: ${error.message}`;
        statusMsg.className = 'status-message error active';
    }
}

/**
 * Export data to JSON file
 */
function exportData() {
    const exportData = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        regions: regions,
        encounters: encounters
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;

    const today = new Date().toISOString().split('T')[0];
    link.download = `dnd-encounters-${today}.json`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    alert('Data exported successfully!');
}
