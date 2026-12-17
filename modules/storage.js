import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID} from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../data');
const DATA_FILE = path.join(DATA_DIR, 'songs.json');

async function readData() {
    let text;

    try {
        text = await readFile(DATA_FILE, 'utf-8');
    } catch (error) {
        if (error.code === 'ENOENT') {
            await mkdir(DATA_DIR, { recursive: true });
            await writeFile(DATA_FILE, '[]', 'utf-8');
            text = '[]';
        } else {
            throw error;
        }
    }

    let songs;
    try{
        songs = JSON.parse(text);
    } catch (error) {
        throw new Error('songs.json contains invalid JSON');
    }
    if (!Array.isArray(songs)) {
        throw new Error('songs.json must contain an array');
    }
    return songs;
}

async function writeData(songs) {
    await writeFile(DATA_FILE, JSON.stringify(songs, null, 2), 'utf-8');
}


export async function getAll(){
    return await readData();
}

export async function getById(id){
    const songs = await readData();
    return songs.find(song => song.id === id);
}

export async function create(data){
    const songs = await readData();
    const newSong = { ...data, id: randomUUID() };
    songs.push(newSong);
    await writeData(songs);
    return newSong;
}