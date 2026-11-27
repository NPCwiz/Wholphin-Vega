// SPDX-License-Identifier: GPL-2.0-only
// Screens, following Wholphin's ui/nav/Destination.kt.
import type {StackNavigationProp} from '@amazon-devices/react-navigation__stack';
import type {RouteProp} from '@amazon-devices/react-navigation__core';

export type SetupStackParams = {
  ServerList: undefined;
  AddServer: undefined;
  Login: {serverId: string; serverName: string; url: string};
};

export type AppStackParams = {
  Home: undefined;
  Library: {parentId: string; name: string; collectionType?: string | null};
  Item: {itemId: string};
  Season: {seriesId: string; seasonId: string; name: string};
  Player: {itemId: string; startPositionTicks?: number};
  Search: undefined;
  Favorites: undefined;
  Settings: undefined;
  License: undefined;
};

export type AppNav = StackNavigationProp<AppStackParams>;
export type AppRoute<K extends keyof AppStackParams> = RouteProp<AppStackParams, K>;
export type SetupNav = StackNavigationProp<SetupStackParams>;
export type SetupRoute<K extends keyof SetupStackParams> = RouteProp<SetupStackParams, K>;
