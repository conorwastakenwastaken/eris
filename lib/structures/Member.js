"use strict";

const Base = require("./Base");
const emitDeprecation = require("../util/emitDeprecation");
const Endpoints = require("../rest/Endpoints");
const User = require("./User");
const VoiceState = require("./VoiceState");

/**
 * Represents a server member
 * @prop {Number?} accentColor The user's banner color, or null if no banner color (REST only)
 * @prop {Array<Object>?} activities The member's current activities
 * @prop {String?} avatar The hash of the member's guild avatar, or null if no guild avatar
 * @prop {Object?} avatarDecorationData The data of the user's avatar decoration, including the asset and sku ID, or null if no avatar decoration
 * @prop {String?} avatarDecorationURL The URL of the user's avatar decoration
 * @prop {String} avatarURL The URL of the user's avatar which can be either a JPG or GIF
 * @prop {String?} banner The hash of the user's banner, or null if no banner (REST only)
 * @prop {String?} bannerURL The URL of the user's banner
 * @prop {Boolean} bot Whether the user is an OAuth bot or not
 * @prop {Object?} clientStatus The member's per-client status
 * @prop {String} clientStatus.desktop The member's status on desktop. Either "online", "idle", "dnd", or "offline". Will be "offline" for bots
 * @prop {String} clientStatus.mobile The member's status on mobile. Either "online", "idle", "dnd", or "offline". Will be "offline" for bots
 * @prop {String} clientStatus.web The member's status on web. Either "online", "idle", "dnd", or "offline". Will be "online" for bots
 * @prop {Object?} collectibles The member's guild collectibles, or the user's collectibles if no guild collectibles
 * @prop {Number?} communicationDisabledUntil Timestamp of timeout expiry. If `null`, the member is not timed out
 * @prop {Number} createdAt Timestamp of user creation
 * @prop {Number} defaultAvatar The index of the user's default avatar
 * @prop {String} defaultAvatarURL The URL of the user's default avatar
 * @prop {String} discriminator The discriminator of the user. If they've migrated to the new username system, this will be "0"
 * @prop {String} displayName The server nickname of the member, their global name, or their username if they don't have either set
 * @prop {Number} flags The member's flags (see Constants)
 * @prop {Object?} game The active game the member is playing
 * @prop {String} game.name The name of the active game
 * @prop {Number} game.type The type of the active game (0 is default, 1 is Twitch, 2 is YouTube)
 * @prop {String?} game.url The URL of the active game
 * @prop {String?} globalName The user's display name, if it is set. For bots, this is the application name
 * @prop {Guild} guild The guild the member is in
 * @prop {Object?} guildAvatarDecorationData The data of the member's guild avatar decoration, or null if no guild avatar decoration
 * @prop {String?} guildAvatarDecorationURL The URL of the member's guild avatar decoration
 * @prop {String?} guildBanner The hash of the member's guild banner, or null if no guild banner
 * @prop {String?} guildBannerURL The URL of the member's guild banner
 * @prop {Object?} guildCollectibles The member's guild collectibles, or null if no guild collectibles
 * @prop {String?} guildTagBadgeURL The URL of the member's primary guild tag badge
 * @prop {String} highestRole The ID of the member's highest role
 * @prop {String} id The ID of the member
 * @prop {Number?} joinedAt Timestamp of when the member joined the guild
 * @prop {String} mention A string that mentions the member
 * @prop {String?} nick The server nickname of the member
 * @prop {Boolean?} pending Whether the member has not yet passed the guild's Membership Screening requirements
 * @prop {Permission} permission [DEPRECATED] The guild-wide permissions of the member. Use Member#permissions instead
 * @prop {Permission} permissions The guild-wide permissions of the member
 * @prop {Number?} premiumSince Timestamp of when the member boosted the guild
 * @prop {Object?} primaryGuild The primary guild of the user, or null if no primary guild. See User#primaryGuild
 * @prop {Array<String>} roles An array of role IDs this member is a part of
 * @prop {String} staticAvatarURL The URL of the user's avatar (always a JPG)
 * @prop {String} status The member's status. Either "online", "idle", "dnd", or "offline"
 * @prop {String} tag The username and discriminator of the user
 * @prop {User} user The user object of the member
 * @prop {String} username The username of the user
 * @prop {VoiceState} voiceState The voice state of the member
 */
class Member extends Base {
  constructor(data, guild, client) {
    super(data.id || data.user.id);
    if (!data.id && data.user) {
      data.id = data.user.id;
    }
    if ((this.guild = guild)) {
      this.user = guild.shard.client.users.get(data.id);
      if (!this.user && data.user) {
        this.user = guild.shard.client.users.add(data.user, guild.shard.client);
      }
      if (!this.user) {
        throw new Error("User associated with Member not found: " + data.id);
      }
    } else if (data.user) {
      if (!client) {
        this.user = new User(data.user);
      } else {
        this.user = client.users.update(data.user, client);
      }
    } else {
      this.user = null;
    }

    this.nick = null;
    this.roles = [];
    this.update(data);
  }

  update(data) {
    if (data.collectibles !== undefined) {
      this.guildCollectibles = data.collectibles;
    }

    // Handle updates from voice states
    if (data.hasOwnProperty("channel_id") && this.guild) {
      const state = this.guild.voiceStates.get(this.id);
      if (data.channel_id === null && !data.mute && !data.deaf) {
        this.guild.voiceStates.delete(this.id);
      } else if (state) {
        state.update(data);
      } else if (data.channel_id || data.mute || data.deaf || data.suppress) {
        this.guild.voiceStates.update(data);
      }
      if (data.hasOwnProperty("member")) {
        data = data.member;
      }
    }
    if (data.status !== undefined) {
      this.status = data.status;
    }
    if (data.joined_at !== undefined) {
      this.joinedAt = data.joined_at ? Date.parse(data.joined_at) : null;
    }
    if (data.client_status !== undefined) {
      this.clientStatus = Object.assign({ web: "offline", desktop: "offline", mobile: "offline" }, data.client_status);
    }
    if (data.activities !== undefined) {
      this.activities = data.activities;
    }
    if (data.premium_since !== undefined) {
      this.premiumSince = data.premium_since === null ? null : Date.parse(data.premium_since);
    }
    if (data.nick !== undefined) {
      this.nick = data.nick;
    }
    if (data.roles !== undefined) {
      this.roles = data.roles;
    }
    if (data.pending !== undefined) {
      this.pending = data.pending;
    }
    if (data.avatar !== undefined) {
      this.avatar = data.avatar;
    }
    if (data.avatar_decoration_data !== undefined) {
      this.guildAvatarDecorationData = data.avatar_decoration_data;
    }
    if (data.banner !== undefined) {
      this.guildBanner = data.banner;
    }
    if (data.communication_disabled_until !== undefined) {
      if (data.communication_disabled_until !== null) {
        this.communicationDisabledUntil = Date.parse(data.communication_disabled_until);
      } else {
        this.communicationDisabledUntil = data.communication_disabled_until;
      }
    }
    if (data.flags !== undefined) {
      this.flags = data.flags;
    }
    if (data.user !== undefined) {
      this.user.update(data.user);
    }
  }

  get accentColor() {
    return this.user.accentColor;
  }

  get avatarDecorationData() {
    return this.user.avatarDecorationData;
  }

  get avatarDecorationURL() {
    return this.user.avatarDecorationURL;
  }

  get avatarURL() {
    return this.avatar ? this.guild.shard.client._formatImage(Endpoints.GUILD_AVATAR(this.guild.id, this.id, this.avatar)) : this.user.avatarURL;
  }

  get banner() {
    return this.user.banner;
  }

  get bannerURL() {
    return this.user.bannerURL;
  }

  get bot() {
    return this.user.bot;
  }

  get collectibles() {
    return this.guildCollectibles || this.user.collectibles;
  }

  get createdAt() {
    return this.user.createdAt;
  }

  get defaultAvatar() {
    return this.user.defaultAvatar;
  }

  get defaultAvatarURL() {
    return this.user.defaultAvatarURL;
  }

  get discriminator() {
    return this.user.discriminator;
  }

  get displayName() {
    return this.nick || this.globalName || this.username;
  }

  get game() {
    return this.activities && this.activities.length > 0 ? this.activities[0] : null;
  }

  get globalName() {
    return this.user.globalName;
  }

  get guildAvatarDecorationURL() {
    return this.guildAvatarDecorationData ? `${Endpoints.CDN_URL}${Endpoints.USER_AVATAR_DECORATION(this.guildAvatarDecorationData.asset)}.png` : null;
  }

  get guildBannerURL() {
    return this.guildBanner ? this.guild.shard.client._formatImage(Endpoints.GUILD_MEMBER_BANNER(this.guild.id, this.id, this.guildBanner)) : null;
  }

  get guildTagBadgeURL() {
    return this.user.guildTagBadgeURL;
  }

  get highestRole() {
    let highest;

    for (const roleID of this.roles) {
      const role = this.guild.roles.get(roleID);

      if (role && (typeof role.position !== "number" || !isFinite(role.position))) {
        const roles = this.roles.filter((id) => this.guild.roles.has(id));
        return roles.map((id) => this.guild.roles.get(id)).sort((a, b) => b.position - a.position)[0].id;
      }

      if (role && (!highest || role.position > highest.position)) {
        highest = role;
      }
    }

    return highest ? highest.id : this.guild.id;
  }

  get mention() {
    return `<@!${this.id}>`;
  }

  get permission() {
    emitDeprecation("MEMBER_PERMISSION");
    this.guild.shard.client.emit("warn", "[DEPRECATED] Member#permission is deprecated. Use Member#permissions instead");
    return this.permissions;
  }

  get permissions() {
    return this.guild.permissionsOf(this);
  }

  get primaryGuild() {
    return this.user.primaryGuild;
  }

  get staticAvatarURL() {
    return this.user.staticAvatarURL;
  }

  get tag() {
    return this.user.tag;
  }

  get username() {
    return this.user.username;
  }

  get voiceState() {
    if (this.guild && this.guild.voiceStates.has(this.id)) {
      return this.guild.voiceStates.get(this.id);
    } else {
      return new VoiceState({
        id: this.id,
      });
    }
  }

  /**
   * Add a role to the guild member
   * @arg {String} roleID The ID of the role
   * @arg {String} [reason] The reason to be displayed in audit logs
   * @returns {Promise}
   */
  addRole(roleID, reason) {
    return this.guild.shard.client.addGuildMemberRole.call(this.guild.shard.client, this.guild.id, this.id, roleID, reason);
  }

  /**
   * Ban the user from the guild
   * @arg {Number} [options.deleteMessageDays=0] [DEPRECATED] Number of days to delete messages for, between 0-7 inclusive
   * @arg {Number} [options.deleteMessageSeconds=0] Number of seconds to delete messages for, between 0 and 604,800 inclusive
   * @arg {String} [options.reason] The reason to be displayed in audit logs
   * @arg {String} [reason] [DEPRECATED] The reason to be displayed in audit logs
   * @returns {Promise}
   */
  ban(options, reason) {
    return this.guild.shard.client.banGuildMember.call(this.guild.shard.client, this.guild.id, this.id, options, reason);
  }

  /**
   * Get the member's avatar with the given format and size
   * @arg {String} [format] The filetype of the avatar ("jpg", "jpeg", "png", "gif", or "webp")
   * @arg {Number} [size] The size of the avatar (any power of two between 16 and 4096)
   * @returns {String}
   */
  dynamicAvatarURL(format, size) {
    if (!this.avatar) {
      return this.user.dynamicAvatarURL(format, size);
    }
    return this.guild.shard.client._formatImage(Endpoints.GUILD_AVATAR(this.guild.id, this.id, this.avatar), format, size);
  }

  /**
   * Get the member's guild banner with the given format and size
   * @arg {String} [format] The filetype of the banner ("jpg", "jpeg", "png", "gif", or "webp")
   * @arg {Number} [size] The size of the banner (any power of two between 16 and 4096)
   * @returns {String?}
   */
  dynamicGuildBannerURL(format, size) {
    return this.guildBanner ? this.guild.shard.client._formatImage(Endpoints.GUILD_MEMBER_BANNER(this.guild.id, this.id, this.guildBanner), format, size) : null;
  }

  /**
   * Get the member's primary guild tag badge with the given format and size
   * @arg {String} [format] The filetype of the badge ("jpg", "jpeg", "png", "webp", or "avif")
   * @arg {Number} [size] The size of the badge (any power of two between 16 and 4096)
   * @returns {String?}
   */
  dynamicGuildTagBadgeURL(format, size) {
    return this.user.dynamicGuildTagBadgeURL(format, size);
  }

  /**
   * Edit the guild member
   * @arg {Object} options The properties to edit
   * @arg {String?} [options.avatar] The new guild avatar for the current bot user, as a base64 data URI (set to null to remove)
   * @arg {String?} [options.banner] The new guild banner for the current bot user, as a base64 data URI (set to null to remove)
   * @arg {String?} [options.bio] The new guild bio for the current bot user (set to null to remove)
   * @arg {String?} [options.channelID] The ID of the voice channel to move the member to (must be in voice). Set to `null` to disconnect the member
   * @arg {Date?} [options.communicationDisabledUntil] When the user's timeout should expire. Set to `null` to instantly remove timeout
   * @arg {Boolean} [options.deaf] Server deafen the user
   * @arg {Number} [options.flags] The user's flags - `OR` the `BYPASSES_VERIFICATION` flag (4) to make the member exempt from verification requirements, `NAND` the flag to make the member not exempt
   * @arg {Boolean} [options.mute] Server mute the user
   * @arg {String} [options.nick] Set the user's server nickname, "" to remove
   * @arg {Array<String>} [options.roles] The array of role IDs the user should have
   * @arg {String} [reason] The reason to be displayed in audit logs
   * @returns {Promise}
   */
  edit(options, reason) {
    return this.guild.shard.client.editGuildMember.call(this.guild.shard.client, this.guild.id, this.id, options, reason);
  }

  /**
   * Kick the member from the guild
   * @arg {String} [reason] The reason to be displayed in audit logs
   * @returns {Promise}
   */
  kick(reason) {
    return this.guild.shard.client.kickGuildMember.call(this.guild.shard.client, this.guild.id, this.id, reason);
  }

  /**
   * Remove a role from the guild member
   * @arg {String} roleID The ID of the role
   * @arg {String} [reason] The reason to be displayed in audit logs
   * @returns {Promise}
   */
  removeRole(roleID, reason) {
    return this.guild.shard.client.removeGuildMemberRole.call(this.guild.shard.client, this.guild.id, this.id, roleID, reason);
  }

  /**
   * Unban the user from the guild
   * @arg {String} [reason] The reason to be displayed in audit logs
   * @returns {Promise}
   */
  unban(reason) {
    return this.guild.shard.client.unbanGuildMember.call(this.guild.shard.client, this.guild.id, this.id, reason);
  }

  toJSON(props = []) {
    return super.toJSON([
      "activities",
      "communicationDisabledUntil",
      "guildAvatarDecorationData",
      "guildBanner",
      "guildCollectibles",
      "joinedAt",
      "nick",
      "pending",
      "premiumSince",
      "roles",
      "status",
      "user",
      "voiceState",
      ...props,
    ]);
  }
}

module.exports = Member;
