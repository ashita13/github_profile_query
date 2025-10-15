const GITHUB_API_URL = 'https://api.github.com/users';
let developers = [];
let currentDevelopers = [];
let updateInterval;
let countdown = 20;
let db;
const DB_NAME = 'DevelopersDB';
const DB_VERSION = 1;
const STORE_NAME = 'developers';

// DOM elements
const developersContainer = document.getElementById('developers-container');
const usernameInput = document.getElementById('username-input');
const searchBtn = document.getElementById('search-btn');
const profileModal = document.getElementById('profile-modal');
const modalContent = document.getElementById('modal-content');
const closeModal = document.querySelector('.close-modal');
const countdownElement = document.getElementById('countdown');
const devIdInput = document.getElementById('dev-id');
const devUrlInput = document.getElementById('dev-url');
const devLocationInput = document.getElementById('dev-location');
const addDevBtn = document.getElementById('add-dev-btn');
const deleteLastBtn = document.getElementById('delete-last-btn');
const deleteAllBtn = document.getElementById('delete-all-btn');
const deleteIdInput = document.getElementById('delete-id');
const deleteIdBtn = document.getElementById('delete-id-btn');
const dbMessage = document.getElementById('db-message');
const storedDevelopersList = document.getElementById('stored-developers-list');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    fetchDevelopers();
    setupEventListeners();
    initIndexedDB();
});

// Setup event listeners
function setupEventListeners() {
    searchBtn.addEventListener('click', searchUser);
    usernameInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') searchUser();
    });
    
    closeModal.addEventListener('click', function() {
        profileModal.style.display = 'none';
    });
    
    window.addEventListener('click', function(e) {
        if (e.target === profileModal) {
            profileModal.style.display = 'none';
        }
    });
    
    addDevBtn.addEventListener('click', addDeveloperToDB);
    deleteLastBtn.addEventListener('click', deleteLastDeveloper);
    deleteAllBtn.addEventListener('click', deleteAllDevelopers);
    deleteIdBtn.addEventListener('click', function() {
        deleteDeveloperById();
    });
}

// Fetch developers from GitHub API
async function fetchDevelopers() {
    try {
        const response = await fetch(GITHUB_API_URL);
        developers = await response.json();
        selectRandomDevelopers();
        startAutoUpdate();
    } catch (error) {
        console.error('Error fetching developers:', error);
        developersContainer.innerHTML = `
            <div>
                <p>Failed to load developers. Please check your connection and try again.</p>
            </div>
        `;
    }
}

// 6 random developers
function selectRandomDevelopers() {
    if (developers.length === 0) return;
    
    const shuffled = [...developers].sort(() => 0.5 - Math.random());
    currentDevelopers = shuffled.slice(0, 6);
    
    displayDevelopers(currentDevelopers);
}

// Display developers
function displayDevelopers(devs) {
    developersContainer.innerHTML = '';
    
    if (devs.length === 0) {
        developersContainer.innerHTML = '<p>No developers to display</p>';
        return;
    }
    
    devs.forEach(dev => {
        const devCard = document.createElement('div');
        devCard.className = 'developer-card';
        devCard.addEventListener('click', () => showDeveloperDetails(dev.login));
        
        devCard.innerHTML = `
            <div class="developer-header">
                <img src="${dev.avatar_url}" alt="${dev.login}" class="avatar" onerror="this.src='https://via.placeholder.com/60?text=No+Image'">
                <div>
                    <div class="username">${dev.login}</div>
                    ${dev.site_admin ? '<span class="admin-badge">Admin</span>' : ''}
                </div>
            </div>
            <div class="developer-info">
                <div class="info-item">
                    <i class="fas fa-globe"></i>
                    <span>${dev.html_url || '<span class="null-value">NULL</span>'}</span>
                </div>
                <div class="info-item">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${dev.location || '<span class="null-value">NULL</span>'}</span>
                </div>
            </div>
        `;
        
        developersContainer.appendChild(devCard);
    });
}

// Start auto-update of developers
function startAutoUpdate() {
    if (updateInterval) clearInterval(updateInterval);
    
    countdown = 20;
    countdownElement.textContent = countdown;
    
    const countdownInterval = setInterval(() => {
        countdown--;
        countdownElement.textContent = countdown;
        
        if (countdown <= 0) {
            clearInterval(countdownInterval);
        }
    }, 1000);
    
    updateInterval = setInterval(() => {
        selectRandomDevelopers();
        countdown = 20;
        countdownElement.textContent = countdown;
    }, 20000);
}

// Search for a specific user
async function searchUser() {
    const username = usernameInput.value.trim();
    if (!username) {
        alert('Please enter a username');
        return;
    }
    
    try {
        const response = await fetch(`${GITHUB_API_URL}/${username}`);
        if (!response.ok) {
            throw new Error('User not found');
        }
        
        const user = await response.json();
        showDeveloperDetails(user.login, user);
    } catch (error) {
        alert('User not found. Please check the username and try again.');
        console.error('Error searching user:', error);
    }
}

// Show developer details
async function showDeveloperDetails(username, userData = null) {
    try {
        let user = userData;
        
        if (!user) {
            const response = await fetch(`${GITHUB_API_URL}/${username}`);
            user = await response.json();
        }
        
        modalContent.innerHTML = `
            <div class="modal-developer-header">
                <img src="${user.avatar_url}" alt="${user.login}" class="modal-avatar" onerror="this.src='https://via.placeholder.com/100?text=No+Image'">
                <div>
                    <div class="modal-username">${user.login}</div>
                    ${user.site_admin ? '<span class="admin-badge">Admin</span>' : ''}
                </div>
            </div>
            <div class="modal-info-grid">
                <div class="modal-info-item">
                    <div class="modal-info-label">Name</div>
                    <div class="modal-info-value">${user.name || '<span class="null-value">NULL</span>'}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Homepage URL</div>
                    <div class="modal-info-value">${user.html_url || '<span class="null-value">NULL</span>'}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Location</div>
                    <div class="modal-info-value">${user.location || '<span class="null-value">NULL</span>'}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Company</div>
                    <div class="modal-info-value">${user.company || '<span class="null-value">NULL</span>'}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Blog</div>
                    <div class="modal-info-value">${user.blog || '<span class="null-value">NULL</span>'}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Bio</div>
                    <div class="modal-info-value">${user.bio || '<span class="null-value">NULL</span>'}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Twitter</div>
                    <div class="modal-info-value">${user.twitter_username ? `@${user.twitter_username}` : '<span class="null-value">NULL</span>'}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Public Repos</div>
                    <div class="modal-info-value">${user.public_repos}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Followers</div>
                    <div class="modal-info-value">${user.followers}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Following</div>
                    <div class="modal-info-value">${user.following}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Created At</div>
                    <div class="modal-info-value">${new Date(user.created_at).toLocaleDateString()}</div>
                </div>
                <div class="modal-info-item">
                    <div class="modal-info-label">Last Updated</div>
                    <div class="modal-info-value">${new Date(user.updated_at).toLocaleDateString()}</div>
                </div>
            </div>
        `;
        
        profileModal.style.display = 'block';
    } catch (error) {
        console.error('Error fetching user details:', error);
        modalContent.innerHTML = `
            <div style="text-align: center; padding: 20px; color: #f85149;">
                <i class="fas fa-exclamation-triangle" style="font-size: 2rem; margin-bottom: 10px;"></i>
                <p>Failed to load user details. Please try again.</p>
            </div>
        `;
        profileModal.style.display = 'block';
    }
}

// Initialize IndexedDB
function initIndexedDB() {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = function(event) {
        console.error('IndexedDB error:', event.target.error);
        showDBMessage('Failed to initialize database', 'error');
    };
    
    request.onsuccess = function(event) {
        db = event.target.result;
        console.log('IndexedDB initialized successfully');
        loadStoredDevelopers();
    };
    
    request.onupgradeneeded = function(event) {
        db = event.target.result;
        const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        objectStore.createIndex('url', 'url', { unique: false });
        objectStore.createIndex('location', 'location', { unique: false });
    };
}

// Add developer to IndexedDB
function addDeveloperToDB() {
    const id = devIdInput.value.trim();
    const url = devUrlInput.value.trim().toUpperCase();
    const location = devLocationInput.value.trim();
    
    if (!id) {
        showDBMessage('Developer ID is required', 'error');
        return;
    }
    
    if (!url) {
        showDBMessage('Homepage URL is required', 'error');
        return;
    }
    
    if (!url.startsWith('HTTP://') && !url.startsWith('HTTPS://')) {
        showDBMessage('Homepage URL must start with HTTP:// or HTTPS://', 'error');
        return;
    }
    
    if (!location) {
        showDBMessage('Location is required', 'error');
        return;
    }
    
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const objectStore = transaction.objectStore(STORE_NAME);
    
    const getRequest = objectStore.get(id);
    
    getRequest.onsuccess = function(event) {
        if (event.target.result) {
            showDBMessage('Developer ID already exists', 'error');
            return;
        }
        
        const addRequest = objectStore.add({
            id: id,
            url: url,
            location: location
        });
        
        addRequest.onsuccess = function() {
            showDBMessage('Developer added successfully', 'success');
            clearInputs();
            loadStoredDevelopers();
        };
        
        addRequest.onerror = function(event) {
            console.error('Error adding developer:', event.target.error);
            showDBMessage('Failed to add developer', 'error');
        };
    };
    
    getRequest.onerror = function(event) {
        console.error('Error checking developer ID:', event.target.error);
        showDBMessage('Failed to check developer ID', 'error');
    };
}

// Load stored developers from IndexedDB
function loadStoredDevelopers() {
    if (!db) return;
    
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const objectStore = transaction.objectStore(STORE_NAME);
    const request = objectStore.getAll();
    
    request.onsuccess = function(event) {
        const developers = event.target.result;
        displayStoredDevelopers(developers);
    };
    
    request.onerror = function(event) {
        console.error('Error loading developers:', event.target.error);
    };
}

// Display stored developers
function displayStoredDevelopers(developers) {
    storedDevelopersList.innerHTML = '';
    
    if (developers.length === 0) {
        storedDevelopersList.innerHTML = '<p>No developers stored</p>';
        return;
    }
    
    developers.forEach(dev => {
        const devItem = document.createElement('div');
        devItem.className = 'developer-item';
        devItem.innerHTML = `
            <div class="developer-item-info">
                <strong>ID:</strong> ${dev.id} | 
                <strong>URL:</strong> ${dev.url} | 
                <strong>Location:</strong> ${dev.location}
            </div>
            <div class="developer-item-actions">
                <button class="btn btn-danger delete-dev-btn" data-id="${dev.id}">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
        
        storedDevelopersList.appendChild(devItem);
    });
    
    document.querySelectorAll('.delete-dev-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.getAttribute('data-id');
            deleteDeveloperById(id);
        });
    });
}

// Delete last developer
function deleteLastDeveloper() {
    if (!db) return;
    
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const objectStore = transaction.objectStore(STORE_NAME);
    const request = objectStore.openCursor(null, 'prev');
    
    request.onsuccess = function(event) {
        const cursor = event.target.result;
        if (cursor) {
            const deleteRequest = objectStore.delete(cursor.key);
            
            deleteRequest.onsuccess = function() {
                showDBMessage('Last developer deleted successfully', 'success');
                loadStoredDevelopers();
            };
            
            deleteRequest.onerror = function(event) {
                console.error('Error deleting developer:', event.target.error);
                showDBMessage('Failed to delete developer', 'error');
            };
        } else {
            showDBMessage('No developers to delete', 'error');
        }
    };
    
    request.onerror = function(event) {
        console.error('Error finding last developer:', event.target.error);
        showDBMessage('Failed to delete last developer', 'error');
    };
}

// Delete all developers
function deleteAllDevelopers() {
    if (!db) return;
    
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const objectStore = transaction.objectStore(STORE_NAME);
    const request = objectStore.clear();
    
    request.onsuccess = function() {
        showDBMessage('All developers deleted successfully', 'success');
        loadStoredDevelopers();
    };
    
    request.onerror = function(event) {
        console.error('Error deleting all developers:', event.target.error);
        showDBMessage('Failed to delete all developers', 'error');
    };
}

// Delete developer by ID
function deleteDeveloperById(id = null) {
    if (!db) {
        showDBMessage('Database not initialized', 'error');
        return;
    }
    
    let deleteId;
    if (id === null) {
        deleteId = deleteIdInput.value.trim();
    } else {
        deleteId = String(id).trim();
    }
    
    if (!deleteId || deleteId === '') {
        showDBMessage('Please enter a valid Developer ID', 'error');
        return;
    }
    
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const objectStore = transaction.objectStore(STORE_NAME);
    
    const getRequest = objectStore.get(deleteId);
    
    getRequest.onsuccess = function(event) {
        if (!event.target.result) {
            showDBMessage(`Developer with ID "${deleteId}" not found`, 'error');
            return;
        }
        
        const deleteRequest = objectStore.delete(deleteId);
        
        deleteRequest.onsuccess = function() {
            showDBMessage(`Developer "${deleteId}" deleted successfully`, 'success');
            if (id === null) {
                deleteIdInput.value = '';
            }
            loadStoredDevelopers();
        };
        
        deleteRequest.onerror = function(event) {
            console.error('Error deleting developer:', event.target.error);
            showDBMessage(`Failed to delete developer "${deleteId}"`, 'error');
        };
    };
    
    getRequest.onerror = function(event) {
        console.error('Error checking developer ID:', event.target.error);
        showDBMessage('Error checking developer ID', 'error');
    };
    
    transaction.onerror = function(event) {
        console.error('Transaction error:', event.target.error);
        showDBMessage('Database transaction failed', 'error');
    };
}

// Show database message
function showDBMessage(message, type) {
    dbMessage.textContent = message;
    dbMessage.className = type === 'error' ? 'error-message' : 'success-message';
    
    setTimeout(() => {
        dbMessage.textContent = '';
        dbMessage.className = '';
    }, 3000);
}

// Clear input fields
function clearInputs() {
    devIdInput.value = '';
    devUrlInput.value = '';
    devLocationInput.value = '';
}

