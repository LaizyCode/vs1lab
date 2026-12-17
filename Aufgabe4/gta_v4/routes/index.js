// File origin: VS1LAB A3, A4

/**
 * This script defines the main router of the GeoTag server.
 * It's a template for exercise VS1lab/Aufgabe3
 * Complete all TODOs in the code documentation.
 */

/**
 * Define module dependencies.
 */

const express = require('express');
const router = express.Router();
let tagId = 0;
const defaultRadius = 500000; 

/**
 * The module "geotag" exports a class GeoTagStore. 
 * It represents geotags.
 */
// eslint-disable-next-line no-unused-vars
const GeoTag = require('../models/geotag');

/**
 * The module "geotag-store" exports a class GeoTagStore. 
 * It provides an in-memory store for geotag objects.
 */
// eslint-disable-next-line no-unused-vars
const GeoTagStore = require('../models/geotag-store');

// App routes (A3)

/**
 * The module "geotag-store" exports a class GeoTagStore. 
 * It provides an in-memory store for geotag objects.
 * 
 * TODO: implement the module in the file "../models/geotag-store.js"
 */
// eslint-disable-next-line no-unused-vars
const GeoTagExamples = require('../models/geotag-examples');
const tagStore = new GeoTagStore();
for (const tag of GeoTagExamples.tagList) {
    const geoTag = new GeoTag(tag[1], tag[2], tag[0], tag[3], tagId);
    tagId++;
    tagStore.addGeoTag(geoTag);
}

/**
 * Route '/' for HTTP 'GET' requests.
 * (https://expressjs.com/en/4x/api/application/#appget)
 *
 * Requests cary no parameters
 *
 * As response, the ejs-template is rendered without geotag objects.
 */

// TODO: extend the following route example if necessary
router.get('/', (req, res) => {
    const tags = [];
    for (const tag of GeoTagExamples.tagList) {
        const geoTag = new GeoTag(tag[1], tag[2], tag[0], tag[3], tagId);
        tagId++;
        tags.push(geoTag);
    }
    res.render('index', {
        taglist: tags,
        latitude: '',
        longitude: ''
    });
});

/**
 * Route '/tagging' for HTTP 'POST' requests.
 * (https://expressjs.com/en/4x/api/application/#apppost)
 *
 * Requests cary the fields of the tagging form in the body.
 * (https://expressjs.com/en/4x/api/request/#reqbody)
 *
 * Based on the form data, a new geotag is created and stored.
 *
 * As response, the ejs-template is rendered with geotag objects.
 * All result objects are located in the proximity of the new geotag.
 * To this end, "GeoTagStore" provides a method to search geotags 
 * by radius around a given location.
 */

router.post("/tagging", (req, res) => {
    const { latitude, longitude, name, hashtag } = req.body;

    const newTag = new GeoTag(latitude, longitude, name, hashtag, tagId);
    tagId++;

    tagStore.addGeoTag(newTag);

    res.render("index", {
        taglist: tagStore.getNearbyGeoTags(newTag),
        latitude: latitude,
        longitude: longitude
    });
});

/**
 * Route '/discovery' for HTTP 'POST' requests.
 * (https://expressjs.com/en/4x/api/application/#apppost)
 *
 * Requests cary the fields of the discovery form in the body.
 * This includes coordinates and an optional search term.
 * (https://expressjs.com/en/4x/api/request/#reqbody)
 *
 * As response, the ejs-template is rendered with geotag objects.
 * All result objects are located in the proximity of the given coordinates.
 * If a search term is given, the results are further filtered to contain 
 * the term as a part of their names or hashtags. 
 * To this end, "GeoTagStore" provides methods to search geotags 
 * by radius and keyword.
 */

router.post("/discovery", (req, res) => {
    const { latitude, longitude, searchTerm } = req.body;

    const term = (searchTerm || '').trim();

    const matchingTags = tagStore.searchNearbyGeoTags(
        { latitude, longitude },
        term
    );

    res.render("index", {
        taglist: matchingTags,
        latitude: latitude,
        longitude: longitude
    });
});

/**
 * Route '/' for HTTP 'GET' requests.
 * (https://expressjs.com/en/4x/api/application/#appget)
 *
 * Requests cary no parameters
 *
 * As response, the ejs-template is rendered without geotag objects.
 */

router.get('/', (req, res) => {
  res.render('index', { taglist: [] })
});

// API routes (A4)

/**
 * Route '/api/geotags' for HTTP 'GET' requests.
 * (https://expressjs.com/en/4x/api/application/#appget)
 *
 * Requests contain the fields of the Discovery form as query.
 * (https://expressjs.com/en/4x/api/request/#reqquery)
 *
 * As a response, an array with Geo Tag objects is rendered as JSON.
 * If 'searchterm' is present, it will be filtered by search term.
 * If 'latitude' and 'longitude' are available, it will be further filtered based on radius.
 */

router.get("/api/geotags", (req,res) => {
  const latitude = req.query.latitude; 
  const longitude = req.query.longitude;
  const radiusParameter = req.query.radius;
  const radius = radiusParameter != null ? radiusParameter : defaultRadius;
  const searchTerm = req.query.searchTerm; 
  const result = [];
  
  if(!(latitude && longitude) && !searchTerm){
    res.status(400).json({"error: ": "No location or searchterm passed"});
    return;
  }

  if(!latitude || !longitude){
    result = tagStore.searchOnlyTerm(searchTerm);
  }
  else if(searchTerm){
    result = tagStore.searchNearbyGeoTags({longitude, latitude}, searchTerm.trim(), radius);
  }
  else {
    result = tagStore.getNearbyGeoTags({longitude, latitude}, radius);
  }

  if (req.query.page !== undefined || req.query.limit !== undefined) {
        const limit = Math.max(1, parseInt(req.query.limit, 10) || 5);
        const totalItems = result.length;
        const totalPages = Math.max(1, Math.ceil(totalItems / limit));

        let currentPage = parseInt(req.query.page, 10) || 1;
        currentPage = Math.min(Math.max(1, currentPage), totalPages);

        const startIndex = (currentPage - 1) * limit;
        const paginatedItems = result.slice(startIndex, startIndex + limit);

        return res.status(200).json({
            items: paginatedItems,
            currentPage: currentPage,
            totalPages: totalPages,
            totalItems: totalItems
        });
  }
  else{
     res.status(400).json({"error": "Pagination is missing"});
  }
});


/**
 * Route '/api/geotags' for HTTP 'POST' requests.
 * (https://expressjs.com/en/4x/api/application/#apppost)
 *
 * Requests contain a GeoTag as JSON in the body.
 * (https://expressjs.com/en/4x/api/request/#reqbody)
 *
 * The URL of the new resource is returned in the header as a response.
 * The new resource is rendered as JSON in the response.
 */

router.post("/api/geotags", (req,res) => {
  const latitude = req.body.latitude; 
  const longitude = req.body.longitude;
  const name = req.body.name;
  if(!latitude || !longitude || !name){
    res.status(400).json({"error": "Longitude, latitude or name is missing"});
    return;
  }

  const hashtagParameter = req.body.hashtag;
  const hashtag = hashtagParameter != null ? hashtagParameter : "";

  const geoTag = new GeoTag(latitude, longitude, name, hashtag, tagId);
  tagId++;

  tagStore.addGeoTag(geoTag);

  res.status(201).json({"Success" : "GeoTag has been added"});
});


/**
 * Route '/api/geotags/:id' for HTTP 'GET' requests.
 * (https://expressjs.com/en/4x/api/application/#appget)
 *
 * Requests contain the ID of a tag in the path.
 * (https://expressjs.com/en/4x/api/request/#reqparams)
 *
 * The requested tag is rendered as JSON in the response.
 */
router.get("/api/geotags/:id", (req,res) => {
  const id = req.params.id;
  const tag = tagStore.searchGeoTagById(id);
  if (!tag){
    res.status(400).json({"error": "There is no tag with id " + id});
    return;
  }
  res.status(200).json(tag);
});



/**
 * Route '/api/geotags/:id' for HTTP 'PUT' requests.
 * (https://expressjs.com/en/4x/api/application/#appput)
 *
 * Requests contain the ID of a tag in the path.
 * (https://expressjs.com/en/4x/api/request/#reqparams)
 * 
 * Requests contain a GeoTag as JSON in the body.
 * (https://expressjs.com/en/4x/api/request/#reqbody)
 *
 * Changes the tag with the corresponding ID to the sent value.
 * The updated resource is rendered as JSON in the response. 
 */
router.put("/api/geotags/:id", (req,res) => {
  const id = req.params.id;
  const oldTag = tagStore.searchGeoTagById(id);
  if(!oldTag){
    res.status(400).json({"error": "There is no tag with id " + id});
    return;
  }

  const latitude = req.body.latitude != null ? req.body.latitude : oldTag.latitude;
  const longitude = req.body.longitude != null ? req.body.longitude : oldTag.longitude;
  const name = req.body.name != null ? req.body.name : oldTag.name;
  const hashtag = req.body.hashtag != null ? req.body.hashtag : oldTag.hashtag;

  const updatedGeoTag = new GeoTag(latitude, longitude, name, hashtag, id);

  tagStore.removeGeoTag(oldTag.name);
  tagStore.addGeoTag(updatedGeoTag);

  res.status(200).json(updatedGeoTag);
});



/**
 * Route '/api/geotags/:id' for HTTP 'DELETE' requests.
 * (https://expressjs.com/en/4x/api/application/#appdelete)
 *
 * Requests contain the ID of a tag in the path.
 * (https://expressjs.com/en/4x/api/request/#reqparams)
 *
 * Deletes the tag with the corresponding ID.
 * The deleted resource is rendered as JSON in the response.
 */

router.delete("/api/geotags/:id", (req,res) => {
  const id = req.params.id;
  const tag = tagStore.searchGeoTagById(id);
  if(!tag){
    res.status(400).json({"error": "There is no tag with id " + id});
    return;
  }
  tagStore.removeGeoTag(tag.name);
  res.status(200).json(tag);
});

module.exports = router;
