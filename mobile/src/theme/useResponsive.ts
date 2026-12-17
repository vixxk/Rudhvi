import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

export interface ResponsiveMetrics {
  rawWidth: number;
  rawHeight: number;
  width: number;
  height: number;
  scaleWidth: (size: number) => number;
  scaleHeight: (size: number) => number;
  scaleFont: (size: number) => number;
  horizontalPadding: number;
  contentWidth: number;
  gridGap: number;
  gridItemWidth: number;
  avatarSize: number;
  heroBannerHeight: number;
  pujaCardWidth: number;
  pujaImageHeight: number;
  productCardWidth: number;
  productImageHeight: number;
}

export function useResponsive(): ResponsiveMetrics {
  const { width: rawWidth, height: rawHeight } = useWindowDimensions();

  return useMemo(() => {
    // Constrain phone layout width if rendered on large screen/tablet so proportions stay intact
    const width = Math.min(rawWidth, 480);
    const height = rawHeight;

    // Scaling helpers
    const scaleWidth = (size: number): number => Math.round((width / BASE_WIDTH) * size);
    const scaleHeight = (size: number): number => Math.round((height / BASE_HEIGHT) * size);
    const scaleFont = (size: number): number => {
      const factor = width / BASE_WIDTH;
      return Math.round(size * Math.min(Math.max(factor, 0.85), 1.15));
    };

    const horizontalPadding = Math.round(width * 0.042);
    const contentWidth = width - horizontalPadding * 2;

    // Grid element sizing (4 items per row)
    const gridGap = Math.round(width * 0.025);
    const gridItemWidth = Math.floor((contentWidth - gridGap * 3) / 4);
    const avatarSize = Math.round(Math.min(gridItemWidth * 0.88, 68));

    // Hero banner height based on width aspect ratio
    const heroBannerHeight = Math.round(contentWidth * 0.52);

    // Puja card width (approx 2.4 cards visible across the screen)
    const pujaCardWidth = Math.round(width * 0.38);
    const pujaImageHeight = Math.round(pujaCardWidth * 0.88);

    // Product card width (approx 3.2 cards visible across screen)
    const productCardWidth = Math.round(width * 0.28);
    const productImageHeight = Math.round(productCardWidth * 0.85);

    return {
      rawWidth,
      rawHeight,
      width,
      height,
      scaleWidth,
      scaleHeight,
      scaleFont,
      horizontalPadding,
      contentWidth,
      gridGap,
      gridItemWidth,
      avatarSize,
      heroBannerHeight,
      pujaCardWidth,
      pujaImageHeight,
      productCardWidth,
      productImageHeight,
    };
  }, [rawWidth, rawHeight]);
}
