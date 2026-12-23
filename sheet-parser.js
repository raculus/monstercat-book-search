const axios = require("axios");

class SheetParser {
  constructor() {
    this.url =
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vQoqrsT1WfzcJGM2VFfuUSP4b0TK4W2H3p43PNKSXhJUKij5uWOfb9Q-Z9rwuzilAFztHv5Y19ikh5X/pub?output=tsv";
    this.bookList = [];
    this.bookcaseNumList = [];
    this.initPromise = this.init();
  }

  async init() {
    this.bookList = await this.parseBookList();
    this.bookcaseNumList = this.parseBookcaseNums();
  }

  async ready() {
    if (this.initPromise) {
      await this.initPromise;
    }
  }

  getBookList() {
    return this.bookList;
  }

  getBookcaseNumList() {
    return this.bookcaseNumList;
  }

  async fetchSheet(retries = 3) {
    try {
      const response = await axios.get(this.url);
      return response.data;
    } catch (error) {
      console.error("Error fetching spreadsheet data:", error.message);
      if (retries > 0) {
        console.log(`Retrying... (${retries} left)`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return await this.fetchSheet(retries - 1);
      }
      throw error;
    }
  }

  // 장르	제목	권수	완결여부	책장번호	칸번호	비고
  async parseBookList() {
    const csvData = await this.fetchSheet();
    const rows = csvData.split(/\r?\n/);
    const books = rows
      .slice(1)
      .map((row) => {
        const [
          genre = "",
          title = "",
          volume = "",
          isComplete = "",
          bookcaseNum = "",
          columnNum = "",
          note = "",
        ] = row.split("\t").map((col) => col.trim());
        return {
          genre,
          title,
          volume,
          isComplete,
          bookcaseNum,
          columnNum,
          note,
        };
      })
      .filter((book) => {
        const hasValidBookcaseNum =
          book.bookcaseNum !== "" && !isNaN(parseInt(book.bookcaseNum, 10));
        const hasContent = Boolean(
          book.title || book.genre || book.volume || book.isComplete
        );
        return hasValidBookcaseNum || hasContent;
      })
      .map((book) => {
        const parsedBookcaseNum = parseInt(book.bookcaseNum, 10);
        const parsedColumnNum = parseInt(book.columnNum, 10);
        return {
          ...book,
          bookcaseNum:
            book.bookcaseNum !== "" && !isNaN(parsedBookcaseNum)
              ? String(parsedBookcaseNum)
              : "?",
          columnNum: !isNaN(parsedColumnNum) ? String(parsedColumnNum) : "",
        };
      });
    return books;
  }

  parseBookcaseNums() {
    const bookcaseSet = new Set();

    this.bookList.forEach((book) => {
      if (book.bookcaseNum === "" || isNaN(book.bookcaseNum)) {
        return;
      } else if (!bookcaseSet.has(book.bookcaseNum)) {
        bookcaseSet.add(book.bookcaseNum);
      }
    });
    return Array.from(bookcaseSet);
  }
}

module.exports = SheetParser;
