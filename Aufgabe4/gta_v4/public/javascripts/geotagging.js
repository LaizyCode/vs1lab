// File origin: VS1LAB A2

/* eslint-disable no-unused-vars */

// This script is executed when the browser loads index.html.

// "console.log" writes to the browser's console. 
// The console window must be opened explicitly in the browser.
// Try to find this output in the browser...
console.log("The geoTagging script is going to start...");

let currentPage = 1;
let totalPages = 1;
const ITEMS_PER_PAGE = 5;

const map = new MapManager();

// Here the API used for geolocations is selected
// The following declaration is a 'mockup' that always works and returns a fixed position.
var GEOLOCATION_API = {
    getCurrentPosition: function(onsuccess) {
        onsuccess({
            "coords": {
                "latitude": 49.013790,
                "longitude": 8.390071,
                "altitude": null,
                "accuracy": 39,
                "altitudeAccuracy": null,
                "heading": null,
                "speed": null
            },
            "timestamp": 1775140116396
        });
    }
};

// This is the real API.
// If there are problems with it, comment out the line.
GEOLOCATION_API = navigator.geolocation;


/**
 * TODO: 'updateLocation'
 * A function to retrieve the current location and update the page.
 * It is called once the page has been fully loaded.
 */
function updateLocation(){
    const latInput = document.getElementById("tag-form-latitude").value;
    const lonInput = document.getElementById("tag-form-longitude").value;

    if (latInput && latInput.trim() !== "" && lonInput && lonInput.trim() !== "") {
        document.getElementById("discoveryFilterForm-latitude").value = latInput;
        document.getElementById("discoveryFilterForm-longitude").value = lonInput;
        const location = {
            latitude: parseFloat(latInput),
            longitude: parseFloat(lonInput)
        };
        renderMap(location, []);
        loadDiscoveryPage(1);
    } else {
        LocationHelper.findLocation((location) => {
            document.getElementById("tag-form-latitude").value = location.latitude;
            document.getElementById("tag-form-longitude").value = location.longitude;
            document.getElementById("discoveryFilterForm-latitude").value = location.latitude;
            document.getElementById("discoveryFilterForm-longitude").value = location.longitude;
            
            renderMap(location, []);
            loadDiscoveryPage(1);
        });
    }
}

function renderMap(location, tags) {
    const div = document.getElementById("map");   
    const img = div.querySelector("img");
    const span = div.querySelector("span");
    if (img) img.remove();
    if (span) span.remove();
 
    map.initMap(location.latitude, location.longitude);
    map.updateMarkers(location.latitude, location.longitude, tags);
}

// Wait for the page to fully load its DOM content, then call updateLocation
document.addEventListener("DOMContentLoaded", () => {
    updateLocation();
});

document.getElementById("tag-form").addEventListener("submit", async (e) =>{
    e.preventDefault();
    const sendJson = {
        latitude: document.getElementById("tag-form-latitude").value,
        longitude: document.getElementById("tag-form-longitude").value,
        name: document.getElementById("tag-form-name").value,
        hashtag: document.getElementById("tag-form-hashtag").value
    }
    try {
        const response = await fetch("/api/geotags", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(sendJson)
        });
        if(!response.ok){
            throw new Error(`HTTP-Fehler! Status: ${response.status}`);
        }
    }
    catch (error) {
        console.error("Fehler beim Erstellen: ", error);
    }

    document.getElementById("discoveryFilterForm-latitude").value = sendJson.latitude;
    document.getElementById("discoveryFilterForm-longitude").value = sendJson.longitude;
    loadDiscoveryPage(1);
});

function updateDiscoveryWidget(geoTags) {
    const resultsList = document.getElementById("discoveryResults");
    resultsList.innerHTML = "";

    for (const gtag of geoTags) {
        const li = document.createElement("li");
        li.textContent = `${gtag.name} ( ${gtag.latitude},${gtag.longitude}) ${gtag.hashtag}`;
        resultsList.appendChild(li);
    }

    const lat = parseFloat(document.getElementById("discoveryFilterForm-latitude").value);
    const lon = parseFloat(document.getElementById("discoveryFilterForm-longitude").value);
    map.updateMarkers(lat, lon, geoTags);
}

function updatePaginationControls() {
    const prevBtn = document.getElementById("prevPage");
    const nextBtn = document.getElementById("nextPage");
    const pageInfo = document.getElementById("pageInfo");

    pageInfo.textContent = `Seite ${currentPage} / ${totalPages}`;

    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
}

document.getElementById("prevPage").addEventListener("click", () => {
    if (currentPage > 1) {
        loadDiscoveryPage(currentPage - 1);
    }
});

// Event-Listener für Pfeil nach rechts (>)
document.getElementById("nextPage").addEventListener("click", () => {
    if (currentPage < totalPages) {
        loadDiscoveryPage(currentPage + 1);
    }
});

// Discovery-Formular: Bei neuem Filter immer auf Seite 1 starten
document.getElementById("discoveryFilterForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    await loadDiscoveryPage(1);
});

async function loadDiscoveryPage(page = 1) {
    const searchterm = document.getElementById("discoveryFilterForm-searchterm").value;
    const latitude = document.getElementById("discoveryFilterForm-latitude").value;
    const longitude = document.getElementById("discoveryFilterForm-longitude").value;

    const params = new URLSearchParams();
    if (searchterm) params.append("searchTerm", searchterm);
    if (latitude) params.append("latitude", latitude);
    if (longitude) params.append("longitude", longitude);
    params.append("page", page);
    params.append("limit", ITEMS_PER_PAGE);

    try {
        const response = await fetch(`/api/geotags?${params.toString()}`);
        if (!response.ok) throw new Error(`HTTP-Fehler: ${response.status}`);

        const data = await response.json();

        currentPage = data.currentPage;
        totalPages = data.totalPages;

        updateDiscoveryWidget(data.items);
        updatePaginationControls();
    } catch (error) {
        console.error("Fehler beim Laden der Seite:", error);
    }
}