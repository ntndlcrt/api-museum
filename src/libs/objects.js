// libs/objects.js - Enhanced version
import { promises as fs } from "fs";
import path from "path";

export function slugify(text) {
  if (!text) return "";

  const from = "ÀÁÂÃÄÅàáâãäåÒÓÔÕÖØòóôõöøÈÉÊËèéêëÇçÌÍÎÏìíîïÙÚÛÜùúûüÿÑñ";
  const to = "AAAAAAaaaaaaOOOOOOooooooEEEEeeeeCCIIIIiiiiUUUUuuuuyNn";

  const newText = text
    .split("")
    .map((char) => {
      const index = from.indexOf(char);
      return index !== -1 ? to[index] : char;
    })
    .join("");

  return newText
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/&/g, "-and-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

export async function getAllObjects(host, options = {}) {
  try {
    const filePath = path.join(process.cwd(), "data", "objects.json");
    const fileContents = await fs.readFile(filePath, "utf8");
    const objects = JSON.parse(fileContents);

    // Add pagination support
    const {
      page = 1,
      limit = 50,
      search = "",
      artist = "",
      type = "",
    } = options;

    let filteredObjects = objects.filter((object) => {
      const matchesSearch =
        !search ||
        object.title.toLowerCase().includes(search.toLowerCase()) ||
        object.artist.toLowerCase().includes(search.toLowerCase()) ||
        object.description.toLowerCase().includes(search.toLowerCase());

      const matchesArtist =
        !artist || object.artist.toLowerCase().includes(artist.toLowerCase());

      const matchesType =
        !type || object.type.toLowerCase() === type.toLowerCase();

      return matchesSearch && matchesArtist && matchesType;
    });

    // Add slug and format URLs
    const objectsWithMeta = filteredObjects.map((object, index) => ({
      ...object,
      id: object.id || index + 1,
      slug: slugify(object.title),
      image: object.image?.startsWith("http")
        ? object.image
        : `${host}${object.image}`,
      gallery:
        object.gallery?.map((img) =>
          img.startsWith("http") ? img : `${host}${img}`
        ) || [],
    }));

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedObjects = objectsWithMeta.slice(startIndex, endIndex);

    return {
      objects: paginatedObjects,
      totalCount: objectsWithMeta.length,
      currentPage: page,
      totalPages: Math.ceil(objectsWithMeta.length / limit),
      hasNextPage: endIndex < objectsWithMeta.length,
      hasPrevPage: page > 1,
    };
  } catch (error) {
    console.error("Error reading objects.json:", error);
    throw new Error("Failed to load objects data");
  }
}

export async function getObjectBySlug(slug, host) {
  try {
    const { objects } = await getAllObjects(host);
    const object = objects.find((obj) => obj.slug === slug);

    if (!object) {
      return null;
    }

    // Add related objects (same artist or type)
    const { objects: allObjects } = await getAllObjects(host, { limit: 1000 });
    const relatedObjects = allObjects
      .filter(
        (obj) =>
          obj.slug !== slug &&
          (obj.artist === object.artist || obj.type === object.type)
      )
      .slice(0, 6);

    return {
      ...object,
      relatedObjects,
    };
  } catch (error) {
    console.error("Error getting object by slug:", error);
    throw new Error("Failed to get object");
  }
}

export async function getObjectById(id, host) {
  try {
    const { objects } = await getAllObjects(host);
    return objects.find((obj) => obj.id === parseInt(id));
  } catch (error) {
    console.error("Error getting object by ID:", error);
    throw new Error("Failed to get object");
  }
}

export async function getArtists() {
  try {
    const { objects } = await getAllObjects("", { limit: 1000 });
    const artistCounts = objects.reduce((acc, obj) => {
      acc[obj.artist] = (acc[obj.artist] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(artistCounts)
      .map(([name, count]) => ({ name, count, slug: slugify(name) }))
      .sort((a, b) => b.count - a.count);
  } catch (error) {
    console.error("Error getting artists:", error);
    throw new Error("Failed to get artists");
  }
}
