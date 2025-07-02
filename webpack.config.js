const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const ReactRefreshWebpackPlugin = require('@pmmmwh/react-refresh-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';
  const isDevelopment = argv.mode === 'development';

  return {
    mode: argv.mode || 'development',
    devtool: isProduction ? 'source-map' : 'inline-source-map',
    entry: {
      app: './src/index.tsx',
    },
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: isProduction ? '[name].[contenthash].js' : '[name].js',
      publicPath: '',
      clean: true,
    },
    resolve: {
      extensions: ['.ts', '.tsx', '.js'],
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          use: [
            {
              loader: 'babel-loader',
              options: {
                cacheDirectory: true,
                presets: [
                  '@babel/preset-env',
                  [
                    '@babel/preset-react',
                    {
                      runtime: 'automatic'
                    }
                  ],
                  '@babel/preset-typescript'
                ],

                plugins: [
                  // only in development, for true React Fast Refresh HMR
                  isDevelopment && require.resolve('react-refresh/babel')
                ].filter(Boolean)
              },
            },
          ],
        },
        {
          test: /\.css$/,
          use: [
            isDevelopment
              ? 'style-loader'
              : {
                loader: MiniCssExtractPlugin.loader,
                options: {
                  publicPath: '../',
                },
              },
            {
              loader: 'css-loader',
              options: { importLoaders: 1 },
            },
            'postcss-loader',
          ],
        },
        {
          test: /\.(woff2?|eot|ttf|otf|svg)$/,
          type: 'asset/resource',
          generator: {
            filename: 'fonts/[name][hash][ext]'
          }
        },
        {
          test: /\.(png|jpe?g|gif|bmp)$/i,
          type: 'asset/resource',
          generator: {
            filename: 'images/[name][contenthash][ext]'
          }
        },
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: './src/index.html',
        filename: 'index.html',
        chunks: ['app'],
      }),
      isProduction && new MiniCssExtractPlugin({
        filename: 'styles/[name].[contenthash].css',
      }),
      isDevelopment && new ReactRefreshWebpackPlugin(),
      new webpack.DefinePlugin({
        "process.env.MODE": JSON.stringify(isProduction ? "production" : "development"),
      }),
    ].filter(Boolean),
    devServer: {
      static: {
        directory: path.resolve(__dirname, 'dist'),
      },
      proxy: [
        {
          context: ["/wp-json", "/wp-content"],
          target: "http://localhost:5045"
        }
      ],
      hot: true,
      liveReload: false,
      host: "0.0.0.0",
      open: [`http://localhost:3000?userId=7&username=zmaster&securityKey=e75dfddabca26953a6c9d5f1940aa0fe0ee740132fbedba5b60aed73153cea30&apiBaseUrl=http://localhost:3000/wp-json/v2`],
      port: 3000,
      historyApiFallback: true,
    },
  };
};