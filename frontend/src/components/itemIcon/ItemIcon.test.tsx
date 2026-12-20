/**
 * Tests for ItemIcon: the item's logo (path or full URL) and the first-letter fallback.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vite-plus/test';

import { ItemIcon } from './ItemIcon';

describe('ItemIcon', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the item logo from the images host at the given size', () => {
    const { container } = render(<ItemIcon name="VPN" imageUrl="vpn.png" size={24} />);

    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', `${import.meta.env.VITE_IMAGES_HOST}/vpn.png`);
    expect(img).toHaveAttribute('width', '24');
    expect(img).toHaveAttribute('height', '24');
    expect(img).toHaveAttribute('alt', '');
  });

  it('shows the first letter, upper-cased by style, when there is no image', () => {
    render(<ItemIcon name="  wi-fi" imageUrl={null} size={24} className="text-ink" />);

    const letter = screen.getByText('w');
    expect(letter).toHaveAttribute('aria-hidden', 'true');
    expect(letter).toHaveClass('uppercase', 'text-ink');
  });

  it('falls back to the first letter when the image fails to load', () => {
    const { container } = render(<ItemIcon name="Cloud" imageUrl="cloud.png" size={24} />);

    fireEvent.error(container.querySelector('img')!);

    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();
  });

  it('shows a question mark for a blank name', () => {
    render(<ItemIcon name="   " imageUrl={null} size={24} />);

    expect(screen.getByText('?')).toBeInTheDocument();
  });

  it('uses a full URL as it is', () => {
    const { container } = render(
      <ItemIcon name="VPN" imageUrl="https://cdn.example.com/vpn.svg" size={24} />
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://cdn.example.com/vpn.svg'
    );
  });

  it('tries a new image after the previous one failed', () => {
    const { container, rerender } = render(<ItemIcon name="Cloud" imageUrl="bad.png" size={24} />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).not.toBeInTheDocument();

    rerender(<ItemIcon name="Cloud" imageUrl="good.png" size={24} />);

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      `${import.meta.env.VITE_IMAGES_HOST}/good.png`
    );
  });
});
