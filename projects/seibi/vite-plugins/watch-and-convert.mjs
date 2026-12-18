import fs from 'fs';
import path from 'path';
import os from 'os';
import sharp from 'sharp';
import { globSync } from 'glob';
import dotenv from 'dotenv';

// AVIF変換を行うかどうか
dotenv.config();
const VITE_AVIF_CONVERSION = process.env.VITE_AVIF_CONVERSION || true;

// ホストのローカルIPアドレスを取得
const getLocalIpAddress = () => {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
};

// 共通の定数
const CONVERT_PATTERN = '**/*.{png,jpg,jpeg}';
const COPY_PATTERN = '**/*.{svg,gif,webp,avif,ico,webmanifest}';
const SRC_DIR = path.resolve(process.cwd(), 'src/images');
const OUT_DIR = path.resolve(process.cwd(), 'theme/images');
// WebP/AVIF変換をスキップしてそのままコピーするディレクトリ（src/images からの相対パス）
const SKIP_CONVERT_DIRS = ['favicon'];

// 圧縮率設定（SVG・GIFは将来の圧縮用にオプションを用意）
const config = {
    build: {
        jpgOptions: { quality: 90 },
        pngOptions: { quality: 90 },
        webpOptions: { quality: 90 },
        avifOptions: { quality: 70 },
        svgOptions: { compress: false },
        gifOptions: { compress: false },
    },
    serve: {
        webpOptions: { quality: 50 },
        avifOptions: { quality: 50 },
        svgOptions: { compress: false },
        gifOptions: { compress: false },
    },
};

// メモリ使用量を制限するための設定
const BATCH_SIZE = 5; // 同時に処理する画像数を制限
const PROCESS_INTERVAL = 100; // 処理間隔（ミリ秒）

// ファイル名がコピーファイルかどうかを判定する関数
const isCopyFile = (filename) => {
    const basename = path.basename(filename);
    return / copy|\scopy|\sコピー/.test(basename);
};

/**
 * favicon 配下など、WebP/AVIF変換をスキップするファイルかどうかを判定する
 * @param {string} filePath - 判定するファイルのパス
 * @returns {boolean}
 */
const isSkipConvertFile = (filePath) => {
    const relativePath = path.relative(SRC_DIR, filePath);
    const topDir = relativePath.split(path.sep)[0];
    return SKIP_CONVERT_DIRS.includes(topDir);
};

// 画像ファイルを検索する関数（favicon 配下は変換対象から除外）
const findImageFiles = (dir, pattern = CONVERT_PATTERN) => {
    if (!fs.existsSync(dir)) return [];

    return globSync(`${dir}/${pattern}`, {
        ignore: ['**/*.webp', '**/*.avif'],
    }).filter((file) => !isCopyFile(file) && !isSkipConvertFile(file));
};

// コピー対象（SVG・GIF・WebP・AVIF・ICO・WebManifest＋変換スキップディレクトリのPNG/JPG）を検索する関数
const findCopyFiles = (dir, pattern = COPY_PATTERN) => {
    if (!fs.existsSync(dir)) return [];

    const copyFiles = globSync(`${dir}/${pattern}`).filter((file) => !isCopyFile(file));

    // favicon 配下の PNG/JPG は変換せずコピー対象に含める
    const skipConvertImages = SKIP_CONVERT_DIRS.flatMap((skipDir) =>
        globSync(`${dir}/${skipDir}/**/*.{png,jpg,jpeg}`).filter((file) => !isCopyFile(file))
    );

    return [...copyFiles, ...skipConvertImages];
};

/**
 * @description 画像ファイルをWebPとAVIFに変換する関数
 * @param {string} filePath - 変換する画像ファイルのパス
 * @param {'serve' | 'build'} mode - 変換モード（'serve' または 'build'）
 * @param {boolean} avif - AVIF変換を行うかどうか
 * @param {string|null} srcBaseDir - 入力元ベースディレクトリ（サブディレクトリ構造の基準）
 * @param {string|null} outBaseDir - 出力先ベースディレクトリ
 * @returns {Promise<void>} - 非同期に処理される
 */
const convertToWebPAndAVIF = async (filePath, mode = 'build', avif = VITE_AVIF_CONVERSION, srcBaseDir = null, outBaseDir = null) => {
    const ext = path.extname(filePath).toLowerCase();
    const baseName = path.basename(filePath, ext);

    // srcBaseDir・outBaseDir が指定されている場合はサブディレクトリ構造を維持
    let dirName;
    if (srcBaseDir && outBaseDir) {
        const relativePath = path.relative(srcBaseDir, path.dirname(filePath));
        dirName = path.join(outBaseDir, relativePath);
        if (!fs.existsSync(dirName)) {
            fs.mkdirSync(dirName, { recursive: true });
        }
    } else {
        dirName = path.dirname(filePath);
    }

    if (!/\.(png|jpg|jpeg|gif)$/i.test(ext)) return;

    // favicon 配下は変換せずコピーするため、ここでは何もしない
    if (isSkipConvertFile(filePath)) return;

    try {
        // WebP変換を行う
        const webpPath = path.join(dirName, `${baseName}.webp`);
        if (!fs.existsSync(webpPath)) {
            await sharp(filePath).webp(config[mode].webpOptions).toFile(webpPath);
        }

        if (avif === 'true') {
            // AVIF変換を行う
            const avifPath = path.join(dirName, `${baseName}.avif`);
            if (!fs.existsSync(avifPath)) {
                await sharp(filePath).avif(config[mode].avifOptions).toFile(avifPath);
            }
        }
    } catch (err) {
        console.error('\u001b[1;31m WebP/AVIF変換エラー:', err);
    }
};

/**
 * @description SVG・GIF・WebP・AVIF・ICO・WebManifestファイルをディレクトリ構造を維持してコピーする関数
 * @param {string} filePath - コピー元ファイルのパス
 * @param {'serve' | 'build'} mode - 処理モード（将来の圧縮用）
 * @param {string} srcBaseDir - 入力元ベースディレクトリ
 * @param {string} outBaseDir - 出力先ベースディレクトリ
 * @returns {Promise<void>}
 */
const copyAssetFile = async (filePath, mode = 'build', srcBaseDir = SRC_DIR, outBaseDir = OUT_DIR) => {
    const ext = path.extname(filePath).toLowerCase();
    const fileName = path.basename(filePath);
    const relativePath = path.relative(srcBaseDir, path.dirname(filePath));
    const destDir = path.join(outBaseDir, relativePath);
    const destPath = path.join(destDir, fileName);

    if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
    }

    // 既にコピー済みの場合はスキップ
    if (fs.existsSync(destPath)) return;

    try {
        fs.copyFileSync(filePath, destPath);
    } catch (err) {
        console.error('\u001b[1;31m ファイルコピーエラー:', err);
    }
};

export default function vitePluginWatchAndConvert(command = 'serve') {
    // バッチ処理で画像を変換する関数
    const processImagesBatch = async (imageFiles) => {
        console.log(`\u001b[1;34m ${imageFiles.length} 個の画像をバッチ処理で変換します`);

        for (let i = 0; i < imageFiles.length; i += BATCH_SIZE) {
            const batch = imageFiles.slice(i, i + BATCH_SIZE);

            // バッチ内の画像を並行処理（サブディレクトリ構造を維持して出力）
            await Promise.all(batch.map((filePath) => convertToWebPAndAVIF(filePath, 'build', VITE_AVIF_CONVERSION, SRC_DIR, OUT_DIR)));

            // 次のバッチまで少し待機（メモリ解放のため）
            if (i + BATCH_SIZE < imageFiles.length) {
                await new Promise((resolve) => setTimeout(resolve, PROCESS_INTERVAL));
            }

            console.log(`\u001b[1;34m バッチ ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(imageFiles.length / BATCH_SIZE)} 完了`);
        }

        console.log('\u001b[1;34m すべての画像のWebP/AVIF変換が完了しました');
    };

    // SVG・GIF・WebP・AVIF・ICO・WebManifestファイルをまとめてコピーする関数
    const processCopyFilesBatch = async (copyFiles) => {
        console.log(`\u001b[1;34m ${copyFiles.length} 個のSVG/GIF/WebP/AVIF/ICO/WebManifestファイルをコピーします`);

        for (let i = 0; i < copyFiles.length; i += BATCH_SIZE) {
            const batch = copyFiles.slice(i, i + BATCH_SIZE);
            await Promise.all(batch.map((filePath) => copyAssetFile(filePath, 'build', SRC_DIR, OUT_DIR)));
        }

        console.log('\u001b[1;34m すべてのSVG/GIF/WebP/AVIF/ICO/WebManifestファイルのコピーが完了しました');
    };

    // 開発サーバー起動前にすべての画像を同期的に処理する関数
    const processAllImagesBeforeServerStart = async () => {
        if (!fs.existsSync(SRC_DIR)) return;

        const imageFiles = findImageFiles(SRC_DIR);
        const copyFiles = findCopyFiles(SRC_DIR);

        // SVG・GIF・WebP・AVIF・ICO・WebManifestファイルをコピー → 画像をWebP/AVIF変換
        await processCopyFilesBatch(copyFiles);
        await processImagesBatch(imageFiles);
    };

    // 起動時変換と監視中の再検索が同時に走ると、同じ出力へ二重書き込みになるため直列化する
    let conversionChain = Promise.resolve();
    const enqueueImageSync = (task) => {
        const run = conversionChain.then(task, task);
        conversionChain = run.then(
            () => undefined,
            () => undefined
        );
        return run;
    };

    /**
     * 出力先に WebP（AVIF 変換が有効なら AVIF も）が揃っているか
     * 未出力のファイルだけ再変換対象にする
     * @param {string} filePath
     * @returns {boolean}
     */
    const needsImageConversion = (filePath) => {
        const ext = path.extname(filePath).toLowerCase();
        const baseName = path.basename(filePath, ext);
        const relativeDir = path.relative(SRC_DIR, path.dirname(filePath));
        const outputDir = path.join(OUT_DIR, relativeDir);

        if (!fs.existsSync(path.join(outputDir, `${baseName}.webp`))) return true;

        if (VITE_AVIF_CONVERSION === 'true' && !fs.existsSync(path.join(outputDir, `${baseName}.avif`))) {
            return true;
        }

        return false;
    };

    /**
     * コピー先に同名ファイルがまだ無いものだけコピー対象にする
     * @param {string} filePath
     * @returns {boolean}
     */
    const needsAssetCopy = (filePath) => {
        const relativeDir = path.relative(SRC_DIR, path.dirname(filePath));
        const destPath = path.join(OUT_DIR, relativeDir, path.basename(filePath));
        return !fs.existsSync(destPath);
    };

    // 監視対象のディレクトリを再帰的にすべて取得（呼び出し時点の実ツリー）
    const getTargetDirectories = (dir = SRC_DIR) => {
        if (!fs.existsSync(dir)) return [];

        const targetsDir = [dir];

        fs.readdirSync(dir, { withFileTypes: true })
            .filter((dirent) => dirent.isDirectory())
            .forEach((dirent) => {
                targetsDir.push(...getTargetDirectories(path.join(dir, dirent.name)));
            });

        return targetsDir;
    };

    return {
        name: 'vite-plugin-watch-and-convert-webp',
        // 最も早いタイミングでWebP変換を実行
        configResolved() {
            // 開発モードの場合のみ事前変換を実行
            if (command !== 'build') {
                // Viteの起動メッセージの後に表示されるように少し遅延
                setTimeout(() => {
                    console.log('┃ WordPress \u001b[1;36m http://localhost:8888/wp-admin/\u001b[0m');
                    console.log(`┃ WordPress \u001b[1;36m http://${getLocalIpAddress()}:8888/wp-admin/\u001b[0m`);
                }, 400);
                return enqueueImageSync(() => processAllImagesBeforeServerStart());
            }
        },
        configureServer(server) {
            if (!fs.existsSync(SRC_DIR)) return;

            const watchers = [];
            // ディレクトリ単位の監視で、すでに watch 済みのパス
            const watchedDirectories = new Set();
            let rescanTimer = null;
            let rescanRunning = false;
            let rescanQueued = false;
            // macOS / Windows は src/images 直下の再帰監視で、後から作ったディレクトリのイベントも届く
            let recursiveWatchEnabled = false;

            /**
             * 変換出力や隠しファイルは再検索のきっかけにしない
             * 拡張子の無い新規ディレクトリ名は無視せず、全検索へ回す
             * @param {string|null|undefined} filename
             * @returns {boolean}
             */
            const shouldIgnoreWatchEvent = (filename) => {
                if (!filename) return false;

                const baseName = path.basename(filename);
                if (baseName.startsWith('.')) return true;
                if (/\.webp$|\.avif$/i.test(filename) || isCopyFile(filename)) return true;

                return false;
            };

            /**
             * 変更イベントが連続しても、落ち着いてから1回だけ全検索する
             * フォルダ作成と画像コピーが短時間に続く場合に、画像が揃ってから変換するため
             */
            const scheduleFullRescan = () => {
                if (rescanTimer) clearTimeout(rescanTimer);

                rescanTimer = setTimeout(() => {
                    rescanTimer = null;
                    runRescan();
                }, 400);
            };

            /**
             * Linux など再帰監視が使えない環境向け
             * 再検索のたびにディレクトリツリーを取り直し、起動後に増えたフォルダへ fs.watch を追加する
             */
            const refreshDirectoryWatchers = () => {
                if (recursiveWatchEnabled) return;

                getTargetDirectories().forEach((dir) => {
                    if (watchedDirectories.has(dir)) return;

                    watchedDirectories.add(dir);

                    try {
                        const watcher = fs.watch(dir, (_eventType, filename) => {
                            if (shouldIgnoreWatchEvent(filename)) return;
                            scheduleFullRescan();
                        });
                        watchers.push(watcher);
                    } catch (err) {
                        watchedDirectories.delete(dir);
                        console.error('\u001b[1;31m ディレクトリ監視の開始に失敗しました:', dir, err);
                    }
                });
            };

            /**
             * src/images 以下をその時点のフォルダ構成で全検索し、未変換・未コピーだけ処理する
             * 単一ファイルのパスだけを見ないので、監視開始後に作ったディレクトリも対象になる
             */
            const rescanAllImages = async () => {
                if (!fs.existsSync(SRC_DIR)) return;

                refreshDirectoryWatchers();

                const imageFiles = findImageFiles(SRC_DIR).filter((filePath) => needsImageConversion(filePath));
                const copyFiles = findCopyFiles(SRC_DIR).filter((filePath) => needsAssetCopy(filePath));

                if (copyFiles.length === 0 && imageFiles.length === 0) return;

                await processCopyFilesBatch(copyFiles);
                await processImagesBatch(imageFiles);
            };

            /**
             * 再検索が重なった場合は実行中の処理が終わってからもう一度かける
             */
            const runRescan = async () => {
                if (rescanRunning) {
                    rescanQueued = true;
                    return;
                }

                rescanRunning = true;

                try {
                    await enqueueImageSync(() => rescanAllImages());
                } catch (err) {
                    console.error('\u001b[1;31m 画像ディレクトリの再検索に失敗しました:', err);
                } finally {
                    rescanRunning = false;

                    if (rescanQueued) {
                        rescanQueued = false;
                        scheduleFullRescan();
                    }
                }
            };

            /**
             * Vite の監視（chokidar）は新規ディレクトリの addDir を拾う
             * fs.watch が起動時のフォルダ一覧だけを見ていると取りこぼすため、こちらでも全検索を予約する
             * @param {string} changedPath
             */
            const onViteWatch = (changedPath) => {
                if (!changedPath) return;

                const resolvedPath = path.resolve(changedPath);
                const isInsideSrc = resolvedPath === SRC_DIR || resolvedPath.startsWith(`${SRC_DIR}${path.sep}`);
                if (!isInsideSrc) return;

                const filename = path.relative(SRC_DIR, resolvedPath);
                if (shouldIgnoreWatchEvent(filename)) return;

                scheduleFullRescan();
            };

            try {
                // recursive が使える OS では、後から作った深いディレクトリの追加もこの1本で通知される
                const watcher = fs.watch(SRC_DIR, { recursive: true }, (_eventType, filename) => {
                    if (shouldIgnoreWatchEvent(filename)) return;
                    scheduleFullRescan();
                });
                recursiveWatchEnabled = true;
                watchers.push(watcher);
            } catch {
                // Linux など recursive 非対応のときは、ディレクトリごとに監視して後から追加する
                recursiveWatchEnabled = false;
                refreshDirectoryWatchers();
            }

            server.watcher.add(SRC_DIR);
            server.watcher.on('add', onViteWatch);
            server.watcher.on('change', onViteWatch);
            server.watcher.on('addDir', onViteWatch);

            const closeWatchers = () => {
                if (rescanTimer) clearTimeout(rescanTimer);
                server.watcher.off('add', onViteWatch);
                server.watcher.off('change', onViteWatch);
                server.watcher.off('addDir', onViteWatch);
                watchers.forEach((watcher) => watcher.close());
            };

            server.httpServer?.on('close', closeWatchers);
        },
    };
}
