const fs = require("fs");
const path = require("path");

const dataFile = path.resolve(
  process.env.DATA_FILE || "./server/data/db.json"
);

function initialize() {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });

  if (!fs.existsSync(dataFile)) {
    const initialData = {
      users: [
        { id: "user_1", name: "Sheheryar Khan", email: "sheheryar@draftly.app" },
        { id: "user_2", name: "Alex Morgan", email: "alex@draftly.app" },
        { id: "user_3", name: "Sarah Chen", email: "sarah@draftly.app" }
      ],
      documents: []
    };

    fs.writeFileSync(dataFile, JSON.stringify(initialData, null, 2));
  }
}

function read() {
  initialize();
  return JSON.parse(fs.readFileSync(dataFile, "utf8"));
}

function write(data) {
  initialize();
  const tempFile = `${dataFile}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2));
  fs.renameSync(tempFile, dataFile);
}

module.exports = { read, write };