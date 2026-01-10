# XRift World - パチンコゲーム

マルチプレイヤー対応のパチンコゲームワールドです。

![サムネイル](public/thumbnail.png)

![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber-v9.4-orange)
![License](https://img.shields.io/badge/license-MIT-green)
![XRift World](https://img.shields.io/badge/XRift-World-blue)

## 概要

このプロジェクトは、[XRift](https://xrift.jp)プラットフォームで動作するWebXRワールドです。React Three FiberとRapier物理エンジンを使用して、リアルタイムマルチプレイヤー対応のパチンコゲームを実装しています。

## 特徴

- 🎮 **マルチプレイヤー対応**: 複数のプレイヤーが同時にゲームを観戦可能
- 🎯 **物理エンジン**: Rapierを使用したリアルなボールの動き
- 🔄 **リアルタイム同期**: ボールの軌跡を全プレイヤー間で共有
- 📊 **スコアシステム**: ピンに当たるたびにスコアが加算
- ⚡ **インタラクティブ**: ボタンでボールの発射・リセットが可能

## ゲームの仕組み

1. **ボール発射**: "ボール発射"ボタンをクリックすると、ランダムな位置からボールが発射されます
2. **ピンヒット**: ボールがピンに当たるとスコアが加算されます
3. **同期再生**: 発射したプレイヤー以外は、記録された軌跡を再生する形でボールの動きを確認できます
4. **リセット**: "リセット"ボタンで全ての状態をクリアし、新しいプレイヤーが操作できます

## 技術スタック

- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber/) - React向けThree.jsレンダラー
- [React Three Drei](https://github.com/pmndrs/drei) - React Three Fiber用ヘルパー
- [React Three Rapier](https://github.com/pmndrs/react-three-rapier) - 物理エンジン
- [Vite](https://vitejs.dev/) - 高速ビルドツール
- [Module Federation](https://module-federation.io/) - 動的モジュールローディング

## 開発

### 前提条件

- Node.js 18以上
- npm または yarn

### セットアップ

```bash
# 依存関係のインストール
npm install

# 開発サーバー起動
npm run dev
```

開発サーバーは http://localhost:5173 で起動します。

### ビルド

```bash
# プロダクションビルド
npm run build

# 型チェック
npm run typecheck
```

### XRiftへのアップロード

```bash
# XRift CLIを使用してアップロード
xrift upload world
```

## プロジェクト構成

```
game/
├── public/                 # 静的アセット
│   └── thumbnail.png      # サムネイル画像
├── src/
│   ├── components/        # 3Dコンポーネント
│   │   ├── ball/         # ボール関連コンポーネント
│   │   │   ├── Ball.tsx          # ローカル物理シミュレーション用ボール
│   │   │   └── SyncedBall.tsx    # 同期再生用ボール
│   │   ├── GameBoard.tsx  # ゲーム盤面
│   │   ├── PachinkoGame.tsx # ゲーム本体
│   │   └── Pin.tsx        # ピンコンポーネント
│   ├── constants.ts       # 定数定義
│   ├── dev.tsx            # 開発用エントリーポイント
│   ├── index.tsx          # 本番用エクスポート
│   └── World.tsx          # メインワールドコンポーネント
├── xrift.json             # XRift設定ファイル
└── vite.config.ts         # Vite設定
```

## 実装の詳細

### マルチプレイヤー同期の仕組み

このゲームでは、以下の方法でマルチプレイヤー同期を実現しています：

1. **オーナーシップシステム**: 
   - ボールを発射したプレイヤーが「オーナー」となり、物理シミュレーションを実行
   - 他のプレイヤーは観戦者として、記録された軌跡を再生

2. **位置履歴の記録**:
   - オーナーは1秒ごとにボールの位置履歴を記録
   - `useInstanceState`を使用して全プレイヤー間で状態を共有

3. **軌跡の再生**:
   - 観戦者は記録された位置履歴を補間しながら再生
   - シーケンス番号により、重複再生を防止

### 主要コンポーネント

- **PachinkoGame**: ゲーム全体の管理とUI
- **GameBoard**: ピンの配置と衝突検出
- **Ball**: 物理シミュレーション用のボール（オーナー用）
- **SyncedBall**: 軌跡再生用のボール（観戦者用）
- **Pin**: ピンオブジェクトと衝突イベント

## カスタマイズ

`src/constants.ts`でゲームの設定を変更できます：

- `PACHINKO_CONFIG.rows`: ピンの行数
- `PACHINKO_CONFIG.spacing`: ピン間の間隔
- `BALL_CONFIG.radius`: ボールのサイズ
- `BALL_CONFIG.mass`: ボールの質量
- など

## ライセンス

MIT

## 作者

XRift開発チーム

## 関連リンク

- [XRift公式サイト](https://xrift.jp)
- [XRift World Template](https://github.com/xrift/xrift-world-template)
