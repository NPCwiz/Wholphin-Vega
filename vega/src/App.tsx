// SPDX-License-Identifier: GPL-2.0-only
// Wholphin for Vega. A port of Wholphin (https://github.com/damontecres/Wholphin), GPL-2.0.
import {NavigationContainer, DarkTheme} from '@amazon-devices/react-navigation__native';
import {createStackNavigator} from '@amazon-devices/react-navigation__stack';
import React from 'react';
import {StatusBar} from 'react-native';
import {Loading, Screen} from './components/Screen';
import type {AppStackParams, SetupStackParams} from './navigation/types';
import {ItemScreen} from './screens/detail/ItemScreen';
import {SeasonScreen} from './screens/detail/SeasonScreen';
import {HomeScreen} from './screens/home/HomeScreen';
import {FavoritesScreen} from './screens/library/FavoritesScreen';
import {LibraryScreen} from './screens/library/LibraryScreen';
import {PlayerScreen} from './screens/player/PlayerScreen';
import {SearchScreen} from './screens/search/SearchScreen';
import {LicenseScreen, SettingsScreen} from './screens/settings/SettingsScreen';
import {AddServerScreen} from './screens/setup/AddServerScreen';
import {LoginScreen} from './screens/setup/LoginScreen';
import {ServerListScreen} from './screens/setup/ServerListScreen';
import {SessionProvider, useSessionContext} from './state/session';
import {colorsFor, ThemeContext} from './theme';

const SetupStack = createStackNavigator<SetupStackParams>();
const AppStack = createStackNavigator<AppStackParams>();

function Root() {
  const {ready, session, preferences} = useSessionContext();
  const colors = colorsFor(preferences.theme);
  const navTheme = {
    ...DarkTheme,
    colors: {...DarkTheme.colors, background: colors.background, primary: colors.primary},
  };
  return (
    <ThemeContext.Provider value={colors}>
      <StatusBar hidden />
      {!ready ? (
        <Screen>
          <Loading />
        </Screen>
      ) : (
        <NavigationContainer theme={navTheme}>
          {session ? (
            <AppStack.Navigator
              key={`${session.server.id}:${session.user.id}`}
              screenOptions={{headerShown: false, animation: 'none'}}>
              <AppStack.Screen name="Home" component={HomeScreen} />
              <AppStack.Screen name="Library" component={LibraryScreen} />
              <AppStack.Screen name="Item" component={ItemScreen} />
              <AppStack.Screen name="Season" component={SeasonScreen} />
              <AppStack.Screen name="Player" component={PlayerScreen} options={{animation: 'none'}} />
              <AppStack.Screen name="Search" component={SearchScreen} />
              <AppStack.Screen name="Favorites" component={FavoritesScreen} />
              <AppStack.Screen name="Settings" component={SettingsScreen} />
              <AppStack.Screen name="License" component={LicenseScreen} />
            </AppStack.Navigator>
          ) : (
            <SetupStack.Navigator screenOptions={{headerShown: false, animation: 'none'}}>
              <SetupStack.Screen name="ServerList" component={ServerListScreen} />
              <SetupStack.Screen name="AddServer" component={AddServerScreen} />
              <SetupStack.Screen name="Login" component={LoginScreen} />
            </SetupStack.Navigator>
          )}
        </NavigationContainer>
      )}
    </ThemeContext.Provider>
  );
}

export default function App() {
  return (
    <SessionProvider>
      <Root />
    </SessionProvider>
  );
}
