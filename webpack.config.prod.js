const HtmlWebpackPlugin = require("html-webpack-plugin");
const CopyPlugin = require("copy-webpack-plugin");
const webpack = require("webpack");
const path = require("path");

module.exports = {
  devtool: "source-map",
  devServer: {
    historyApiFallback: true,
  },
  entry: { index: "./src/index.js", sw: "./src/sw.js" },
  mode: "production",
  output: {
    path: path.resolve(__dirname, "build"),
    publicPath: "./",
    // Content hash in the app bundle's name, so browsers and the GitHub Pages
    // CDN fetch the new code after each deploy instead of a cached index.js.
    // sw.js keeps a fixed name, as a service worker must.
    filename: (pathData) =>
      pathData.chunk.name === "sw" ? "[name].js" : "[name].[contenthash].js",
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: "./public/index.html",
      chunks: ["index"],
    }),
    new webpack.DefinePlugin({
      "process.env.API_URL": JSON.stringify("https://vanstaen.github.io/lekreuzbergois/"),
      "process.env.SECRET_PIN": 1789,
    }),
    new CopyPlugin({
      patterns: [
        { from: "public/favicon.svg" },
        { from: "public/favicon-32.png" },
        { from: "public/apple-touch-icon.png" },
        { from: "public/icon-192.png" },
        { from: "public/icon-512.png" },
        { from: "public/manifest.webmanifest" },
        { from: "public/CNAME" },
        { from: "public/robots.txt" },
      ],
    }),
  ],
  resolve: {
    extensions: ["*", ".js", ".jsx", ".tsx", ".ts"],
  },
  module: {
    rules: [
      {
        test: /\.(j|t)sx?$/,
        exclude: /node_modules/,
        loader: require.resolve("babel-loader"),
      },
      {
        test: /\.css$/,
        use: ["style-loader", "css-loader"],
      },
      {
        test: /\.less$/,
        use: ["style-loader", "css-loader", "less-loader"],
      },
      {
        test: /\.s[ac]ss$/i,
        use: ["style-loader", "css-loader", "sass-loader"],
      },
      {
        test: /\.(jpe?g|png|gif|svg)$/i,
        type: 'asset/resource',
      },
      {
        test: /\.(woff(2)?|ttf|eot|svg)(\?v=\d+\.\d+\.\d+)?$/,
        type: 'asset/resource',
      },
    ],
  },
};
