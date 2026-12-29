/** @type {import('next').NextConfig} */
const nextConfig={async redirects(){return [{source:'/tools',destination:'/tools/quick-drawings',permanent:false}]}};
module.exports=nextConfig;
