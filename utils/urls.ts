const ENV = process.env.ENV || 'staging';

const normalizeBaseUrl = (value: string | undefined, fallback: string) => (value || fallback).replace(/\/+$/, '');

const desktopProductBaseUrls: Record<string, string> = {
  staging: normalizeBaseUrl(process.env.DESKTOP_STAGING_PRODUCT_URL, 'https://shop-beta.klwines.com'),
  prod: normalizeBaseUrl(process.env.DESKTOP_PRODUCTION_PRODUCT_URL, 'https://shop.klwines.com'),
};

const mobileProductBaseUrls: Record<string, string> = {
  staging: normalizeBaseUrl(process.env.MOBILE_STAGING_PRODUCT_URL, 'https://shop-beta.klwines.com'),
  prod: normalizeBaseUrl(process.env.MOBILE_PRODUCTION_PRODUCT_URL, 'https://m.klwines.com'),
};

const isMobileHost = (url: string) => {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname.startsWith('m.') || hostname.startsWith('m-');
  } catch {
    return false;
  }
};

const buildAbsoluteUrl = (baseUrl: string, path: string) => {
  const normalizedPath = path.replace(/^\/+/, '');
  return new URL(normalizedPath, `${baseUrl}/`).toString();
};

export const getProductBaseUrlForProject = (projectName: string) => {
  const key = ENV === 'prod' ? 'prod' : 'staging';
  return projectName === 'mobile-safari' ? mobileProductBaseUrls[key] : desktopProductBaseUrls[key];
};

export const getProductBaseUrlForCurrentUrl = (currentUrl: string) => {
  const key = ENV === 'prod' ? 'prod' : 'staging';
  return isMobileHost(currentUrl) ? mobileProductBaseUrls[key] : desktopProductBaseUrls[key];
};

export const getProductDetailsUrl = (sku: string, projectName: string) =>
  buildAbsoluteUrl(getProductBaseUrlForProject(projectName), `/products/details/${sku}`);

export const getProductSearchUrl = (term: string, currentUrl: string) =>
  buildAbsoluteUrl(getProductBaseUrlForCurrentUrl(currentUrl), `/Products?searchText=${encodeURIComponent(term)}`);
