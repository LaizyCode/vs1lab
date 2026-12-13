// File origin: VS1LAB A2

/* eslint-disable no-unused-vars */

// This script is executed when the browser loads index.html.

// "console.log" writes to the browser's console. 
// The console window must be opened explicitly in the browser.
// Try to find this output in the browser...
console.log("The geoTagging script is going to start...");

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

    const mapDiv = document.getElementById("map");
    const tagsJson = mapDiv.getAttribute("data-tags");
    
    let tags = [];
    if (tagsJson) {
        tags = JSON.parse(tagsJson);
    }

    if (latInput && latInput.trim() !== "" && lonInput && lonInput.trim() !== "") {
        const location = {
            latitude: parseFloat(latInput),
            longitude: parseFloat(lonInput)
        };
        renderMap(location, tags);
    } else {
        LocationHelper.findLocation((location) => {
            document.getElementById("tag-form-latitude").value = location.latitude;
            document.getElementById("tag-form-longitude").value = location.longitude;
            document.getElementById("discoveryFilterForm-latitude").value = location.latitude;
            document.getElementById("discoveryFilterForm-longitude").value = location.longitude;
            
            renderMap(location, tags);
        });
    }
}

function renderMap(location, tags) {
    const div = document.getElementById("map");   
    const img = div.querySelector("img");
    const span = div.querySelector("span");
    if (img) img.remove();
    if (span) span.remove();
 
    const map = new MapManager();
    map.initMap(location.latitude, location.longitude);
    map.updateMarkers(location.latitude, location.longitude, tags);
}

// Wait for the page to fully load its DOM content, then call updateLocation
document.addEventListener("DOMContentLoaded", () => {
    updateLocation();
    setUpAjax();
});

function setUpAjax(){
    const tagForm = document.getElementById("tag-form");
    tagForm.addEventListener("submit", async (e) =>{
        e.preventDefault();
        try {
            const sendJson = {
                latitude: document.getElementById("tag-form-latitude").value,
                longitude: document.getElementById("tag-form-longitude").value,
                name: document.getElementById("tag-form-name").value,
                hashtag: document.getElementById("tag-form-hashtag").value
            }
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

        document.getElementById("tag-form-name").value = "";
        document.getElementById("tag-form-hashtag").value = "";
    });

    const discoveryForm = document.getElementById("discoveryFilterForm");
    discoveryForm.addEventListener("submit", async (e) =>{
        e.preventDefault();
        try {
            const params = new URLSearchParams();
            params.append("latitude", document.getElementById("discoveryFilterForm-latitude").value);
            params.append("longitude", document.getElementById("discoveryFilterForm-longitude").value);
            params.append("searchTerm", document.getElementById("discoveryFilterForm-searchterm").value);

            const url = `/api/geotags?${params.toString()}`;
            
            const response = await fetch(url, {
                method: "GET",
                headers: {"Content-Type": "application/json"}
            });
            if(!response.ok){
                throw new Error(`HTTP-Fehler! Status: ${response.status}`);
            }

            const updatedTags = await response.json();
            updateDiscoveryWidget(updatedTags);

            document.getElementById("discoveryFilterForm-searchterm").value = "";
        }
        catch (error) {
            console.error("Fehler beim Erstellen: ", error);
        }
    });
}

function updateDiscoveryWidget(geoTags){
    const resultsList = document.getElementById("discoveryResults");
    resultsList.innerHTML = "";

    for (const gtag of geoTags) {
        const li = document.createElement("li");
        li.textContent = `${gtag.name} ( ${gtag.latitude},${gtag.longitude}) ${gtag.hashtag}`;
        resultsList.appendChild(li);
    }

    const mapElement = document.getElementById("map");
    mapElement.dataset.tags = JSON.stringify(geoTags);

    const lat = document.getElementById("discoveryFilterForm-latitude").value;
    const lon = document.getElementById("discoveryFilterForm-longitude").value;
    mapManager.updateMarkers(lat, lon, geoTags);
}