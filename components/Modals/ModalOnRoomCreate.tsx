"use client";
import { useState } from "react";
import { FaDiscord, FaInstagram, FaTelegram, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import { LuCheck, LuCopy } from "react-icons/lu";
import { trackRoomLinkCopied, trackInviteSent } from "@/lib/analytics";
import { useTranslations } from "@/i18n/I18nProvider";
import { PictureModal } from "@/components/UI/PictureModal";
import { pictureModalPrimaryButtonClass, pictureModalSecondaryButtonClass } from "@/components/UI/classTokens";
import { roomWindowArt } from "@/constants/assets";

interface ModalOnRoomCreateProps {
  showModal: boolean;
  onClose: () => void;
  roomId: string;
  roomUrl: string;
}

const ModalOnRoomCreate = ({ showModal, onClose, roomId, roomUrl }: ModalOnRoomCreateProps) => {
  const [copied, setCopied] = useState(false);
  const t = useTranslations("room");
  const tCommon = useTranslations("common");

  const copyLink = () => {
    navigator.clipboard.writeText(roomUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openShare = (url: string) => window.open(url, "_blank");

  // Instagram and Discord can't be handed a message, so the link is copied and the app opened.
  const shareButtons = [
    {
      name: "WhatsApp",
      icon: <FaWhatsapp className="text-green-400" />,
      onClick: () => {
        openShare(`https://wa.me/?text=${encodeURIComponent(`${t("joinMyWatchParty")} ${roomUrl}`)}`);
        trackInviteSent(roomId, "whatsapp");
      },
    },
    {
      name: "Telegram",
      icon: <FaTelegram className="text-sky-400" />,
      onClick: () => {
        openShare(
          `https://t.me/share/url?url=${encodeURIComponent(roomUrl)}&text=${encodeURIComponent(t("joinMyWatchParty"))}`,
        );
        trackInviteSent(roomId, "telegram");
      },
    },
    {
      name: "X",
      icon: <FaXTwitter className="text-dashText" />,
      onClick: () => {
        openShare(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${t("joinMyWatchPartyOnMovmash")} ${roomUrl}`)}`,
        );
        trackInviteSent(roomId, "share_api");
      },
    },
    {
      name: "Instagram",
      icon: <FaInstagram className="text-pink-400" />,
      onClick: () => {
        copyLink();
        openShare("https://www.instagram.com/");
        trackInviteSent(roomId, "copy_link");
      },
    },
    {
      name: "Discord",
      icon: <FaDiscord className="text-indigo-400" />,
      onClick: () => {
        copyLink();
        openShare("https://discord.com/app");
        trackInviteSent(roomId, "copy_link");
      },
    },
  ];

  return (
    <PictureModal
      open={showModal}
      onClose={onClose}
      look="top"
      art={roomWindowArt.invite}
      artClassName="object-[50%_60%]"
      title={t("inviteTitle")}
      text={t("inviteText")}
      actions={
        <button
          type="button"
          onClick={() => {
            copyLink();
            trackRoomLinkCopied(roomId);
          }}
          className={pictureModalPrimaryButtonClass}
        >
          {copied ? <LuCheck size={18} aria-hidden="true" /> : <LuCopy size={18} aria-hidden="true" />}
          <span aria-live="polite">{tCommon(copied ? "linkCopied" : "copyLink")}</span>
        </button>
      }
    >
      <div className="mt-6 flex gap-2.5 max-md:mt-5">
        {shareButtons.map(({ name, icon, onClick }) => (
          <button
            key={name}
            type="button"
            onClick={onClick}
            aria-label={name}
            title={name}
            className={`${pictureModalSecondaryButtonClass} min-w-0 flex-1 !min-h-12 !px-0 text-xl`}
          >
            {icon}
          </button>
        ))}
      </div>
    </PictureModal>
  );
};

export default ModalOnRoomCreate;
