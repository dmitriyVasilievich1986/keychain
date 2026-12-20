/**
 * Logo of a vault item, falling back to the item's first letter when it has none.
 */

import classnames from 'classnames';
import { useState } from 'react';

import type { ItemIconProps } from './types';

/**
 * Resolves an item's `imageUrl` to an image address: full `http(s)://` URLs are used as they are,
 * anything else is a path under `VITE_IMAGES_HOST`.
 *
 * @param imageUrl - The item's image URL or path.
 * @returns The address to load the image from.
 */
function getIconSrc(imageUrl: string): string {
  return /^https?:\/\//i.test(imageUrl)
    ? imageUrl
    : `${import.meta.env.VITE_IMAGES_HOST}/${imageUrl}`;
}

/**
 * Logo of a vault item, falling back to the item's first letter.
 *
 * Shows the item's image (a full URL, or a path served from `VITE_IMAGES_HOST`) when it has one and
 * it loads; otherwise shows the first letter of the item's name. A new `imageUrl` is tried again
 * even if the previous one failed. The tile itself is drawn by the parent.
 *
 * @param props - Component props.
 * @param props.name - The item's name; its first letter is the fallback.
 * @param props.imageUrl - URL or path of the item's image, or `null` when it has none.
 * @param props.size - Width and height of the image, in pixels.
 * @param props.className - Classes for the fallback letter (color, font size).
 * @returns The item's image or initial.
 */
export function ItemIcon(props: ItemIconProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = props.imageUrl ? getIconSrc(props.imageUrl) : null;

  if (src && src !== failedSrc) {
    return (
      <img
        src={src}
        alt=""
        width={props.size}
        height={props.size}
        className="object-contain"
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <span aria-hidden="true" className={classnames('font-semibold uppercase', props.className)}>
      {props.name.trim().charAt(0) || '?'}
    </span>
  );
}
