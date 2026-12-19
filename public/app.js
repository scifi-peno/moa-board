// 모든 페이지가 같이 쓰는 함수 모음

// 카드 색: CSS 클래스 이름 → 화면에 보이는 이름
const CARD_COLORS = {
  butter: "노랑", peach: "살구", mint: "민트",
  sky: "하늘", lilac: "라벤더", paper: "흰색",
};

// 태그를 만든다. 글자는 textContent로 넣어서 HTML로 해석되지 않게 한다.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function toast(message) {
  let box = document.querySelector(".toast");
  if (!box) box = document.body.appendChild(el("div", "toast"));
  box.textContent = message;
  box.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove("show"), 2600);
}

// ---------- Supabase 연결 ----------

// 둘 다 공개해도 되는 값이다. 데이터는 supabase/schema.sql의 권한 규칙(RLS)이 지킨다.
// secret key(sb_secret_…)나 service_role key는 절대 여기에 넣지 않는다.
const SUPABASE_URL = "https://rvzrkatqqahakpwxiwrf.supabase.co";
const SUPABASE_KEY = "sb_publishable_nPfsM0mHY4iVtKJfTfVa6Q_x-irvDwL";
const PHOTO_BUCKET = "card-images";

if (!window.supabase) toast("화면을 준비하지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요");
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Supabase 오류를 화면에 그대로 보여 줄 한국어 Error로 바꾼다
const ERROR_TEXT = {
  user_already_exists: "이미 가입된 이메일입니다. 로그인 탭에서 들어오세요.",
  email_exists: "이미 가입된 이메일입니다. 로그인 탭에서 들어오세요.",
  invalid_credentials: "이메일 또는 비밀번호가 맞지 않습니다.",
  email_not_confirmed: "이메일로 온 확인 링크를 먼저 눌러 주세요.",
  email_address_invalid: "사용할 수 없는 이메일 주소입니다.",
  validation_failed: "이메일 주소를 다시 확인해 주세요.",
  weak_password: "더 어려운 비밀번호로 정해 주세요.",
  over_request_rate_limit: "요청이 너무 많습니다. 잠시 뒤에 다시 해 주세요.",
  42501: "권한이 없습니다",
};

function toError(error) {
  console.error(error);
  if (/fetch|network/i.test(error.message)) return new Error("인터넷 연결을 확인해 주세요");
  return new Error(ERROR_TEXT[error.code] || "잠시 뒤에 다시 해 주세요");
}

// ---------- 계정 ----------

// 아래 함수들은 실패하면 화면에 그대로 보여 줄 한국어 메시지로 Error를 던진다
async function signUp(email, password) {
  if (password.length < 6) throw new Error("비밀번호를 6자 이상으로 정해 주세요.");
  const { data, error } = await db.auth.signUp({ email, password });
  if (error) throw toError(error);
  if (!data.session) throw new Error("이메일로 온 확인 링크를 누른 뒤 로그인해 주세요.");
  return data.user;
}

async function signIn(email, password) {
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw toError(error);
  return data.user;
}

async function signOut() {
  await db.auth.signOut({ scope: "local" }); // 이 브라우저에서만 로그아웃한다
}

async function currentUser() {
  const { data } = await db.auth.getSession();
  return data.session ? data.session.user : null;
}

// ---------- 보드 ----------

// 내 보드, 최신순. 보드마다 card_count(카드 수)를 붙인다
async function listMyBoards(userId) {
  const { data, error } = await db.from("boards")
    .select("id, title, description, created_at, cards(count)")
    .eq("owner", userId)
    .order("created_at", { ascending: false });
  if (error) throw toError(error);
  return data.map(b => ({ ...b, card_count: b.cards[0].count }));
}

async function createBoard({ title, description }) {
  const { data, error } = await db.from("boards")
    .insert({ title, description: description || null })
    .select().single();
  if (error) throw toError(error);
  return data;
}

// 없는 보드면 null
async function getBoard(id) {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return null;
  const { data, error } = await db.from("boards").select().eq("id", id).maybeSingle();
  if (error) throw toError(error);
  return data;
}

// ---------- 카드 ----------

// ponytail: 최근 300장만 돌려준다. 더 필요하면 "더 보기" 페이지 나누기를 붙인다
async function listCards(boardId) {
  const { data, error } = await db.from("cards").select()
    .eq("board_id", boardId)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw toError(error);
  return data;
}

// photo는 JPEG Blob 또는 null. 사진을 먼저 올리고 그 주소를 카드에 적는다
async function addCard({ board_id, author_name, content, color, photo }) {
  let image_url = null;
  if (photo) {
    const path = board_id + "/" + crypto.randomUUID() + ".jpg";
    const { error } = await db.storage.from(PHOTO_BUCKET).upload(path, photo, { contentType: "image/jpeg" });
    if (error) throw toError(error);
    image_url = db.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  }
  const { data, error } = await db.from("cards")
    .insert({ board_id, author_name, content, color, image_url })
    .select().single();
  if (error) throw toError(error);
  return data;
}

// 보드 주인만 지울 수 있다. 권한이 없으면 오류 없이 0줄이 돌아오므로 줄 수를 확인한다
async function deleteCard(card) {
  const { data, error } = await db.from("cards").delete().eq("id", card.id).select("id");
  if (error) throw toError(error);
  if (data.length === 0) throw new Error("보드 주인만 지울 수 있습니다");
  if (card.image_url) {
    const path = card.image_url.split("/" + PHOTO_BUCKET + "/")[1];
    const { error: photoError } = await db.storage.from(PHOTO_BUCKET).remove([path]);
    if (photoError) console.error(photoError); // 카드는 지워졌으므로 계속한다
  }
}

// 카드가 붙거나 지워지면 알려 준다. onStatus는 연결 상태("SUBSCRIBED" 등)를 받는다
function watchCards(boardId, { onInsert, onDelete, onStatus }) {
  const cards = { schema: "public", table: "cards" };
  return db.channel("board-" + boardId)
    .on("postgres_changes", { ...cards, event: "INSERT", filter: "board_id=eq." + boardId }, e => onInsert(e.new))
    // 삭제 알림은 보드별로 거를 수 없고 카드 id만 온다. 화면에 없는 카드면 무시된다
    .on("postgres_changes", { ...cards, event: "DELETE" }, e => onDelete(e.old.id))
    .subscribe(onStatus);
}

function boardLink(id) {
  return new URL("board.html?id=" + id, location.href).href;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("링크를 복사했습니다");
  } catch {
    prompt("아래 링크를 복사하세요", text);
  }
}

function timeAgo(iso) {
  const sec = Math.round((new Date(iso) - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("ko", { numeric: "auto" });
  for (const [unit, size] of [["day", 86400], ["hour", 3600], ["minute", 60]]) {
    if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit);
  }
  return "방금";
}
