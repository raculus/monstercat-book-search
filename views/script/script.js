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
let selectedChosung = "전체";

const CHO = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];

const CHO_NORMALIZE_MAP = {
  ㄲ: "ㄱ",
  ㄸ: "ㄷ",
  ㅃ: "ㅂ",
  ㅆ: "ㅅ",
  ㅉ: "ㅈ",
};

const CHOSUNG_TABS = [
  "전체",
  "ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
  "A-Z", "기타",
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

function getTitleInitialGroup(rawTitle) {
  const trimmed = rawTitle.trim();
  if (!trimmed) return "기타";

  const firstChar = trimmed[0];
  const code = firstChar.charCodeAt(0);

  if (code >= 0xac00 && code <= 0xd7a3) {
    const choIndex = Math.floor((code - 0xac00) / (21 * 28));
    const cho = CHO[choIndex];
    return CHO_NORMALIZE_MAP[cho] || cho;
  }

  if (/[ㄱ-ㅎ]/.test(firstChar)) {
    return CHO_NORMALIZE_MAP[firstChar] || firstChar;
  }

  if (/[a-zA-Z]/.test(firstChar)) {
    return "A-Z";
  }

  return "기타";
}

function renderChosungNav(counts) {
  const navEl = document.querySelector("#chosungNav");
  if (!navEl) return;

  navEl.innerHTML = "";

  CHOSUNG_TABS.forEach((tab) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chosung-btn";
    if (tab === "전체" || tab === "A-Z" || tab === "기타") {
      btn.classList.add("chosung-btn--wide");
    }
    btn.textContent = tab;

    const count = tab === "전체" ? counts.total : counts.byGroup[tab] || 0;
    const isActive = selectedChosung === tab;
    if (isActive) {
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
    } else {
      btn.setAttribute("aria-pressed", "false");
    }

    if (tab !== "전체" && count === 0) {
      btn.disabled = true;
    }

    btn.title = `${tab} (${count}건)`;
    btn.addEventListener("click", () => {
      if (selectedChosung === tab) return;
      selectedChosung = tab;
      applyFilters();
      const tableWrap = document.querySelector(".table-wrap");
      if (tableWrap) tableWrap.scrollTop = 0;
    });

    navEl.appendChild(btn);
  });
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

  const baseMatched = [];
  const counts = { total: 0, byGroup: {} };

  bookList.forEach((book) => {
    const bookcaseNum = book.querySelector(".bookcase-num").textContent.trim();
    const bookcaseMatch = selectedBookcase === "전체" || selectedBookcase === bookcaseNum;

    const rawTitle = book.querySelector("td:nth-child(3)").textContent;
    const title = rawTitle.toLowerCase().replace(/\s+/g, "");
    const keywordMatch = title.includes(searchKeyword);
    const chosungMatch = getChosung(title).includes(searchKeyword);

    if (bookcaseMatch && (keywordMatch || chosungMatch)) {
      const group = getTitleInitialGroup(rawTitle);
      counts.total += 1;
      counts.byGroup[group] = (counts.byGroup[group] || 0) + 1;
      baseMatched.push({ book, group });
    } else {
      book.style.display = "none";
    }
  });

  // 현재 선택된 초성에 결과가 없으면 전체로 표시
  if (selectedChosung !== "전체" && !(counts.byGroup[selectedChosung] > 0)) {
    selectedChosung = "전체";
  }

  const filteredBooks = [];
  baseMatched.forEach(({ book, group }) => {
    if (selectedChosung === "전체" || group === selectedChosung) {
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

  renderChosungNav(counts);
  updateTableScrollbar();
}

const tableWrapEl = document.querySelector(".table-wrap");
const tableScrollbarEl = document.getElementById("tableScrollbar");
const tableScrollbarThumbEl = document.getElementById("tableScrollbarThumb");
let scrollbarRafId = null;
let scrollingTimerId = null;
let isDraggingThumb = false;
let dragStartY = 0;
let dragStartScrollTop = 0;

function updateTableScrollbar() {
  if (!tableWrapEl || !tableScrollbarEl || !tableScrollbarThumbEl) return;

  const thead = tableWrapEl.querySelector(".book-table thead");
  const headerHeight = thead ? thead.offsetHeight : 0;
  tableScrollbarEl.style.top = `${headerHeight + 4}px`;

  const clientHeight = tableWrapEl.clientHeight;
  const scrollHeight = tableWrapEl.scrollHeight;
  const maxScroll = scrollHeight - clientHeight;

  if (maxScroll <= 1) {
    tableScrollbarEl.classList.add("hide");
    return;
  }

  tableScrollbarEl.classList.remove("hide");

  const trackHeight = tableScrollbarEl.clientHeight;
  if (trackHeight <= 0) return;

  const thumbHeight = Math.min(
    trackHeight,
    Math.max(36, Math.round((clientHeight / scrollHeight) * trackHeight))
  );
  const maxThumbOffset = Math.max(0, trackHeight - thumbHeight);
  const scrollRatio = Math.min(1, Math.max(0, tableWrapEl.scrollTop / maxScroll));
  const thumbOffset = scrollRatio * maxThumbOffset;

  tableScrollbarThumbEl.style.height = `${thumbHeight}px`;
  tableScrollbarThumbEl.style.transform = `translateY(${thumbOffset}px)`;
}

if (tableWrapEl && tableScrollbarEl && tableScrollbarThumbEl) {
  tableWrapEl.addEventListener(
    "scroll",
    () => {
      if (scrollbarRafId === null) {
        scrollbarRafId = requestAnimationFrame(() => {
          scrollbarRafId = null;
          updateTableScrollbar();
        });
      }

      tableScrollbarEl.classList.add("is-scrolling");
      clearTimeout(scrollingTimerId);
      scrollingTimerId = setTimeout(() => {
        tableScrollbarEl.classList.remove("is-scrolling");
      }, 700);
    },
    { passive: true }
  );

  window.addEventListener("resize", updateTableScrollbar);

  tableScrollbarThumbEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    isDraggingThumb = true;
    dragStartY = e.clientY;
    dragStartScrollTop = tableWrapEl.scrollTop;
    tableScrollbarEl.classList.add("is-dragging");
    document.body.style.userSelect = "none";

    if (tableScrollbarThumbEl.setPointerCapture) {
      tableScrollbarThumbEl.setPointerCapture(e.pointerId);
    }
  });

  tableScrollbarThumbEl.addEventListener("pointermove", (e) => {
    if (!isDraggingThumb) return;

    const maxScroll = tableWrapEl.scrollHeight - tableWrapEl.clientHeight;
    const trackHeight = tableScrollbarEl.clientHeight;
    const thumbHeight = tableScrollbarThumbEl.offsetHeight;
    const maxThumbOffset = trackHeight - thumbHeight;
    if (maxScroll <= 0 || maxThumbOffset <= 0) return;

    const deltaY = e.clientY - dragStartY;
    const deltaScroll = (deltaY / maxThumbOffset) * maxScroll;
    tableWrapEl.scrollTop = dragStartScrollTop + deltaScroll;
  });

  const stopThumbDrag = (e) => {
    if (!isDraggingThumb) return;

    isDraggingThumb = false;
    tableScrollbarEl.classList.remove("is-dragging");
    document.body.style.userSelect = "";

    if (
      tableScrollbarThumbEl.hasPointerCapture &&
      tableScrollbarThumbEl.hasPointerCapture(e.pointerId)
    ) {
      tableScrollbarThumbEl.releasePointerCapture(e.pointerId);
    }
  };

  tableScrollbarThumbEl.addEventListener("pointerup", stopThumbDrag);
  tableScrollbarThumbEl.addEventListener("pointercancel", stopThumbDrag);

  tableScrollbarEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target === tableScrollbarThumbEl) return;
    e.preventDefault();

    const maxScroll = tableWrapEl.scrollHeight - tableWrapEl.clientHeight;
    const trackRect = tableScrollbarEl.getBoundingClientRect();
    const thumbHeight = tableScrollbarThumbEl.offsetHeight;
    const maxThumbOffset = trackRect.height - thumbHeight;
    if (maxScroll <= 0 || maxThumbOffset <= 0) return;

    const clickOffset = e.clientY - trackRect.top - thumbHeight / 2;
    const clampedOffset = Math.min(maxThumbOffset, Math.max(0, clickOffset));
    tableWrapEl.scrollTop = (clampedOffset / maxThumbOffset) * maxScroll;
  });
}

// 도서명 검색
const searchInput = document.getElementById("searchInput");
searchInput.addEventListener("input", () => {
  if (searchInput.value.trim().length > 0) {
    selectedChosung = "전체";
  }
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
