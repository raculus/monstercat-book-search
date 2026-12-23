async function checkUpdates() {
  try {
    const response = await fetch("/check-updates");
    const data = await response.json();

    if (data.isUpdated) {
      console.log("Data updated. Reloading page...");
      location.reload(); // 페이지 새로고침
    }
  } catch (error) {
    console.error("Error checking updates:", error);
  }
}

// 60초마다 확인
setInterval(checkUpdates, 60000);

let selectedBookcase = "전체";

const CHO = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];

function getChosung(str) {
  let result = "";
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const uniIndex = code - 0xac00;
      const choIndex = Math.floor(uniIndex / (21 * 28));
      result += CHO[choIndex];
    } else {
      result += str[i]; // 한글이 아니면 그대로
    }
  }
  return result;
}

// 검색 필터링
function applyFilters() {
  const bookList = document.querySelectorAll("#bookList > tr");
  const searchInputEl = document.querySelector("#searchInput");
  const clearBtn = document.querySelector("#clearSearchBtn");
  const rawKeyword = searchInputEl.value;
  const searchKeyword = rawKeyword.toLowerCase().replace(/\s+/g, "");

  if (clearBtn) {
    clearBtn.classList.toggle("hide", rawKeyword.length === 0);
  }

  let filteredBooks = [];

  bookList.forEach((book) => {
    const bookcaseNum = book.querySelector(".bookcase-num").textContent.trim();
    const bookcaseMatch = selectedBookcase === "전체" || selectedBookcase === bookcaseNum;

    const title = book.querySelector("td:nth-child(3)").textContent.toLowerCase().replace(/\s+/g, "");
    const keywordMatch = title.includes(searchKeyword);
    const chosungMatch = getChosung(title).includes(searchKeyword);

    if (bookcaseMatch && (keywordMatch || chosungMatch)) {
      filteredBooks.push(book);
    } else {
      book.style.display = "none";
    }
  });

  const resultCountEl = document.querySelector("#resultCount");
  if (resultCountEl) {
    resultCountEl.textContent = filteredBooks.length;
  }

  const emptyStateEl = document.querySelector("#emptyState");
  if (emptyStateEl) {
    emptyStateEl.classList.toggle("hide", filteredBooks.length > 0);
  }

  // 홀수번째 책과 짝수번째 책에 다른 스타일을 적용한다.
  filteredBooks.forEach((book, index) => {
    if (index % 2 === 0) {
      book.classList.remove("odd");
      book.classList.add("even");
    } else {
      book.classList.remove("even");
      book.classList.add("odd");
    }
    book.style.display = "table-row";
  });
}

// 도서명 검색
const searchInput = document.getElementById("searchInput");
searchInput.addEventListener("input", () => {
  applyFilters();
});

const clearSearchBtn = document.getElementById("clearSearchBtn");
if (clearSearchBtn) {
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchInput.focus();
    applyFilters();
  });
}

// 책장 선택
const bookcaseItems = document.querySelectorAll(".bookcase-item");
bookcaseItems.forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    const clickedCode = item.dataset.code;
    selectedBookcase = clickedCode;
    document.querySelector("#dropbtn-bookcase .dropbtn-label").textContent = `책장: ${clickedCode}`;
    applyFilters();
  });
});

applyFilters();
