const { initLogger } = require("./logger");
initLogger();

const bodyParser = require("body-parser");
const ejs = require("ejs");
const express = require("express");
const SheetParser = require("./sheet-parser");
const { scheduleDailyUpdate } = require("./updater");
const app = express();
const port = 3001;

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    if (res.statusCode >= 400) {
      const logFn = res.statusCode >= 500 ? console.error : console.warn;
      logFn(`HTTP ${res.statusCode} ${req.method} ${req.originalUrl} (${Date.now() - start}ms)`);
    }
  });
  next();
});

app.use(express.static("views"));
app.use(bodyParser.urlencoded({ extended: true }));
app.engine("ejs", ejs.renderFile);
app.set("view engine", "ejs");
app.locals.assetVersion = process.env.ASSET_VERSION || Date.now().toString();

let sheet = new SheetParser();
sheet.initPromise
  .then(() => {
    console.log(
      `Sheet loaded: ${sheet.getBookList().length} books (${sheet.getBookcaseNumList().length} bookcases)`
    );
  })
  .catch((error) => {
    console.error("Initial sheet load failed:", error.message);
  });

app.get("/check-updates", async (req, res) => {
  try {
    const sheet2 = new SheetParser();
    await sheet2.ready();

    // 변경 여부 확인
    const isUpdated =
      JSON.stringify(sheet2.getBookList()) !== JSON.stringify(sheet.getBookList());

    if (isUpdated) {
      sheet = sheet2; // 변경 사항 적용
      console.log(
        `Sheet Updated: ${sheet.getBookList().length} books (${sheet.getBookcaseNumList().length} bookcases)`
      );
    }

    res.json({ isUpdated }); // 변경 여부만 응답
  } catch (error) {
    console.error("Failed to check updates:", error.message);
    res.status(500).json({ isUpdated: false });
  }
});

app.get("/", async (req, res) => {
  res.set("Cache-Control", "no-cache");
  try {
    await sheet.ready();
  } catch (error) {
    console.error("Failed to load initial sheet data:", error.message);
  }
  const bookList = sheet.getBookList();
  const bookcaseNums = sheet.getBookcaseNumList();

  res.render("index", {
    bookList: bookList,
    bookcaseNums: bookcaseNums,
  });
});

/*
function managePage(req, res) {
  const bookList = sheetParser.getBookList();
  const bookcaseNums = sheetParser.getBookcaseNums(bookList);
  const manage = sheetParser.getManage();

  res.render("manage", {
    sheetNames: sheetNames,
    bookList: bookList,
    bookcaseNums: bookcaseNums,
    genre: genre,
    manage: manage,
  });
}
app.get("/manage", function (req, res) {
  res.render("check-password", { isFail: false });
});

app.post("/manage", function (req, res) {
  const manage = sheetParser.getManage()[0];
  const input = req.body.password;
  if (input !== manage.PW) {
    res.render("check-password", { isFail: true });
  } else {
    managePage(req, res);
  }
});

app.get("/map", (req, res) => {
  const num = req.query.num;
  res.render("map", {
    num: num,
  });
});
*/

app.listen(port, () => {
  console.log(`Starting server : http://localhost:${port}`);
  scheduleDailyUpdate({ hour: 3, minute: 0 });
});
