/** Props for the vault item icon: the item's logo, or its first letter as a fallback. */
export type ItemIconProps = {
  /** The item's name; its first letter is the fallback. */
  name: string;
  /** Path of the item's image under `VITE_IMAGES_HOST`, or `null` when it has none. */
  imageUrl: string | null;
  /** Width and height of the image, in pixels. */
  size: number;
  /** Classes for the fallback letter (color, font size). */
  className?: string;
};
