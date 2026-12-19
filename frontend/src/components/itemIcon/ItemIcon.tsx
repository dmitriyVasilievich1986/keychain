/**
 * Logo of a vault item, falling back to the item's first letter when it has none.
 */

import classnames from 'classnames';
import { useState } from 'react';

import type { ItemIconProps } from './types';

/**
 * Logo of a vault item, falling back to the item's first letter.
 *
 * Shows the item's image (served from `VITE_IMAGES_HOST`) when it has one and it loads; otherwise
 * shows the first letter of the item's name. The tile itself is drawn by the parent.
 *
 * @param props - Component props.
 * @param props.name - The item's name; its first letter is the fallback.
 * @param props.imageUrl - Path of the item's image, or `null` when it has none.
 * @param props.size - Width and height of the image, in pixels.
 * @param props.className - Classes for the fallback letter (color, font size).
 * @returns The item's image or initial.
 */
export function ItemIcon(props: ItemIconProps) {
  const [failed, setFailed] = useState(false);

  if (props.imageUrl && !failed) {
    return (
      <img
        src={`${import.meta.env.VITE_IMAGES_HOST}/${props.imageUrl}`}
        alt=""
        width={props.size}
        height={props.size}
        className="object-contain"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span aria-hidden="true" className={classnames('font-semibold uppercase', props.className)}>
      {props.name.trim().charAt(0) || '?'}
    </span>
  );
}
