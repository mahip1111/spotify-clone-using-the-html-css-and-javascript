console.log("Lets write js");
let currentSong = new Audio();
let songs = [];
let currFolder = "songs";

// Seconds ko "MM:SS" format mein convert karne ka function
function secondsToMinutesSeconds(seconds) {
    if (isNaN(seconds) || seconds < 0) {
        return "00:00";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    const formattedMinutes = String(minutes).padStart(2, '0');
    const formattedSeconds = String(remainingSeconds).padStart(2, '0');

    return `${formattedMinutes}:${formattedSeconds}`;
}

// Song ke filename ko clean aur readable naam mein badalna
function formatSongName(fileName) {
    let name = decodeURI(fileName)
        .replace(".mp3", "")
        .replace("(PagaiWorld.com)", "")
        .replace("(NowSongs.com)", "")
        .replace("(nowsongs.com)", "")
        .replace("(1)", "")
        .replace("_320", "");

    // Agar filename mein '_' hai (jaise songs_punjabi_..._Song Name), toh aakhri part lo
    if (name.includes("_")) {
        name = name.split("_").pop();
    }

    return name.trim();
}

// Kisi bhi folder se saare .mp3 songs laane aur Your Library mein dikhane ka function
async function getSongs(folder) {
    currFolder = folder;
    let a = await fetch(`${folder}/`);
    let response = await a.text();
    let div = document.createElement("div");
    div.innerHTML = response;
    let as = div.getElementsByTagName("a");

    songs = [];
    for (let index = 0; index < as.length; index++) {
        const element = as[index];
        if (element.href.endsWith(".mp3")) {
            // URL se sirf song ka naam nikalna (dono '/' aur '%5C' ke liye kaam karega)
            let fileName = element.href.split("/").pop();
            if (fileName.includes("%5C")) {
                fileName = fileName.split("%5C").pop();
            }
            songs.push(fileName);
        }
    }

    // Your Library mein songs dikhana
    let songUL = document.querySelector(".songList").getElementsByTagName("ul")[0];
    songUL.innerHTML = "";

    if (songs.length === 0) {
        songUL.innerHTML = `<li style="justify-content: center; cursor: default;">Is playlist mein abhi koi song nahi hai</li>`;
        return songs;
    }

    for (const song of songs) {
        // Har song ka poster img/posters folder se aayega (same naam, bas .mp3 ki jagah .jpg)
        let posterPath = "img/posters/" + song.replace(".mp3", ".jpg");
        let cleanName = formatSongName(song);

        songUL.innerHTML += `<li data-song="${song}">
        <img class="song-poster" width="44" src="${posterPath}" onerror="this.src='img/music.svg'; this.classList.add('invert')" alt="Song poster">
        <div class="info">
            <div title="${cleanName}">${cleanName}</div>
            <div>Audio Track</div>
        </div>
        <div class="playnow">
            <img class="invert" src="img/play.svg" alt="Play">
        </div>
    </li>`;
    }

    // Har song par click listener lagana
    Array.from(document.querySelector(".songList").getElementsByTagName("li")).forEach(e => {
        e.addEventListener("click", () => {
            playMusic(e.dataset.song);
        });
    });

    return songs;
}

// Song play karne ka function
const playMusic = (track, pause = false) => {
    if (!track) return;

    let play = document.getElementById("play");
    currentSong.src = `${currFolder}/` + track;
    if (!pause) {
        currentSong.play();
        play.src = "img/pause.svg";
    }
    document.querySelector(".songinfo").innerHTML = formatSongName(track);
    document.querySelector(".songtime").innerHTML = "00:00 / 00:00";

    // Jo song chal raha hai usko Your Library mein highlight karna
    Array.from(document.querySelectorAll(".songList ul li")).forEach(li => {
        li.classList.toggle("active", li.dataset.song === track);
    });
};

// songs/ folder se saare album cards dikhane ka function
async function displayAlbums() {
    let folders = [];

    try {
        let a = await fetch("songs/");
        let response = await a.text();
        let div = document.createElement("div");
        div.innerHTML = response;
        let anchors = div.getElementsByTagName("a");

        for (const e of Array.from(anchors)) {
            let rawHref = e.getAttribute("href") || "";
            if (!rawHref || rawHref.endsWith(".mp3") || rawHref.includes(".htaccess") || rawHref.startsWith("?")) {
                continue;
            }

            // '/' , '\' aur '%5C' teeno ko handle karke folder ka naam nikalna
            let cleanHref = rawHref.replaceAll("\\", "/").replaceAll("%5C", "/");
            if (cleanHref.endsWith("/")) {
                cleanHref = cleanHref.slice(0, -1);
            }
            let folder = cleanHref.split("/").pop();

            if (!folder || folder === "songs" || folder === ".." || folder === ".") {
                continue;
            }

            if (!folders.includes(folder)) {
                folders.push(folder);
            }
        }
    } catch (err) {
        console.log("Could not read songs/ folder list, using default albums");
    }

    // Agar server se folder list na mile toh default album folders use karo
    if (folders.length === 0) {
        folders = [
            "Angry_(mood)", "Bright_(mood)", "Chill_(mood)", "cs",
            "Dark_(mood)", "Diljit", "Funky_(mood)", "karan aujla",
            "Love_(mood)", "ncs", "Uplifting_(mood)"
        ];
    }

    let cardContainer = document.querySelector(".cardContainer");
    cardContainer.innerHTML = "";

    for (const folder of folders) {
        try {
            let infoRes = await fetch(`songs/${folder}/info.json`);
            if (!infoRes.ok) continue;
            let info = await infoRes.json();

            cardContainer.innerHTML += `<div data-folder="${folder}" class="card">
                <div class="play">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                        xmlns="http://www.w3.org/2000/svg">
                        <path d="M5 20V4L19 12L5 20Z" stroke="#141B34" fill="#000" stroke-width="1.5"
                            stroke-linejoin="round" />
                    </svg>
                </div>
                <img src="songs/${folder}/cover.jpg" alt="${info.title}">
                <h2>${info.title}</h2>
                <p>${info.description}</p>
            </div>`;
        } catch (err) {
            console.log("Skipping folder:", folder);
        }
    }

    // Kisi bhi album card par click karne par uski playlist load karo
    Array.from(document.getElementsByClassName("card")).forEach(e => {
        e.addEventListener("click", async item => {
            let folderName = item.currentTarget.dataset.folder;
            songs = await getSongs(`songs/${folderName}`);
            if (songs.length > 0) {
                playMusic(songs[0]);
            }
        });
    });
}

async function main() {
    // Shuru mein songs/ folder ke saare songs load karo
    await getSongs("songs");
    if (songs.length > 0) {
        playMusic(songs[0], true);
    }

    // Page par saare album cards dikhao
    await displayAlbums();

    let play = document.getElementById("play");
    let previous = document.getElementById("previous");
    let next = document.getElementById("next");

    // Play / Pause button
    play.addEventListener("click", () => {
        if (currentSong.paused) {
            currentSong.play();
            play.src = "img/pause.svg";
        } else {
            currentSong.pause();
            play.src = "img/play.svg";
        }
    });

    // Song ka time aur seekbar circle update karna
    currentSong.addEventListener("timeupdate", () => {
        document.querySelector(".songtime").innerHTML = `${secondsToMinutesSeconds(currentSong.currentTime)} / ${secondsToMinutesSeconds(currentSong.duration)}`;
        if (currentSong.duration) {
            document.querySelector(".circle").style.left = (currentSong.currentTime / currentSong.duration) * 100 + "%";
        }
    });

    // Seekbar par click karke song aage/peeche karna
    document.querySelector(".seekbar").addEventListener("click", e => {
        let percent = (e.offsetX / e.target.getBoundingClientRect().width) * 100;
        document.querySelector(".circle").style.left = percent + "%";
        currentSong.currentTime = ((currentSong.duration) * percent) / 100;
    });

    // Mobile/tablet par hamburger click se Your Library kholna
    document.querySelector(".hamburger").addEventListener("click", () => {
        document.querySelector(".left").style.left = "0";
    });

    // Close button click se Your Library band karna
    document.querySelector(".close").addEventListener("click", () => {
        document.querySelector(".left").style.left = "-130%";
    });

    // Previous song button
    previous.addEventListener("click", () => {
        if (songs.length === 0) return;
        let currentTrack = currentSong.src.split("/").slice(-1)[0];
        let index = songs.indexOf(currentTrack);
        if (index - 1 >= 0) {
            playMusic(songs[index - 1]);
        }
    });

    // Next song button
    next.addEventListener("click", () => {
        if (songs.length === 0) return;
        let currentTrack = currentSong.src.split("/").slice(-1)[0];
        let index = songs.indexOf(currentTrack);
        if (index + 1 < songs.length) {
            playMusic(songs[index + 1]);
        }
    });

    // Volume slider se awaz kam/zyada karna
    let volumeInput = document.querySelector(".range").getElementsByTagName("input")[0];
    volumeInput.addEventListener("input", (e) => {
        currentSong.volume = parseInt(e.target.value) / 100;
        let volIcon = document.querySelector(".volume>img");
        if (currentSong.volume > 0) {
            volIcon.src = volIcon.src.replace("mute.svg", "volume.svg");
        } else {
            volIcon.src = volIcon.src.replace("volume.svg", "mute.svg");
        }
    });

    // Volume icon par click karke mute / unmute karna
    document.querySelector(".volume>img").addEventListener("click", e => {
        if (e.target.src.includes("volume.svg")) {
            e.target.src = e.target.src.replace("volume.svg", "mute.svg");
            currentSong.volume = 0;
            volumeInput.value = 0;
        } else {
            e.target.src = e.target.src.replace("mute.svg", "volume.svg");
            currentSong.volume = 0.1;
            volumeInput.value = 10;
        }
    });
}

main();
