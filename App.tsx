import React from 'react';
import { View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold,
  Poppins_700Bold, Poppins_800ExtraBold,
} from '@expo-google-fonts/poppins';
import './src/calendarioLocale';
import HomeScreen from './src/screens/HomeScreen';
import ClientesScreen from './src/screens/ClientesScreen';
import TareasScreen from './src/screens/TareasScreen';
import CalendarioScreen from './src/screens/CalendarioScreen';
import PresupuestosScreen from './src/screens/PresupuestosScreen';
import ItemsScreen from './src/screens/ItemsScreen';
import DisenoIAScreen from './src/screens/DisenoIAScreen';
import TabBar from './src/components/TabBar';
import MenuButton from './src/components/MenuButton';
import DrawerContent from './src/components/DrawerContent';
import { navigationRef } from './src/navigationRef';
import { colors } from './src/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

function TabsRoot() {
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Inicio' }} />
      <Tab.Screen name="Calendario" component={CalendarioScreen} />
      <Tab.Screen name="DisenoIA" component={DisenoIAScreen} options={{ title: 'Diseño IA' }} />
      <Tab.Screen name="Tareas" component={TareasScreen} />
      <Tab.Screen name="Clientes" component={ClientesScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [fuentesListas] = useFonts({
    Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold,
    Poppins_700Bold, Poppins_800ExtraBold,
  });

  if (!fuentesListas) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef}>
        <StatusBar style="dark" />
        <Drawer.Navigator
          screenOptions={{ headerShown: true, header: () => <MenuButton />, drawerPosition: 'left' }}
          drawerContent={(props) => <DrawerContent {...props} />}
        >
          <Drawer.Screen name="Tabs" component={TabsRoot} />
          <Drawer.Screen name="Presupuestos" component={PresupuestosScreen} />
          <Drawer.Screen name="Items" component={ItemsScreen} />
        </Drawer.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
