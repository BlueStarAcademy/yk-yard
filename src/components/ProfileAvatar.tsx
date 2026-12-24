"use client";

import { useId } from "react";

type ProfileAvatarProps = {
  nickname: string;
  image?: string | null;
  size?: number;
};

export function ProfileAvatar({ nickname, image, size = 38 }: ProfileAvatarProps) {
  const uid = useId().replace(/:/g, "");
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="yk-profile-avatar"
        src={image}
        alt=""
        width={size}
        height={size}
      />
    );
  }

  const fillId = `yk-avatar-fill-${uid}`;
  const helmId = `yk-avatar-helm-${uid}`;

  return (
    <span
      className="yk-profile-avatar is-default"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 64 64" width={size} height={size} focusable="false">
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3d4a63" />
            <stop offset="100%" stopColor="#1a2233" />
          </linearGradient>
          <linearGradient id={helmId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f3e2a8" />
            <stop offset="100%" stopColor="#c6a24a" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="32" fill={`url(#${fillId})`} />
        <circle cx="32" cy="27" r="11" fill="#e8d7b0" />
        <path
          d="M14 54c2.8-10.4 10.2-16 18-16s15.2 5.6 18 16"
          fill="#d8c39a"
        />
        <path
          d="M18.5 24.5c1.4-8.2 6.8-13 13.5-13s12.1 4.8 13.5 13H18.5Z"
          fill={`url(#${helmId})`}
        />
        <rect x="16" y="23.5" width="32" height="4.2" rx="2" fill="#b0892e" />
        <circle cx="32" cy="18.2" r="2.1" fill="#f6e7b2" />
      </svg>
      <span className="yk-sr-only">{nickname}</span>
    </span>
  );
}
