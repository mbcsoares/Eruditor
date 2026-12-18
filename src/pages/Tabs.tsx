import React, { useState, useEffect } from 'react';
import { Redirect, Route, useHistory, useLocation } from 'react-router-dom';
import {
  IonTabs,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonFab,
  IonFabButton,
  IonMenu,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonMenuToggle,
  IonBadge,
} from '@ionic/react';
import {
  gitNetworkOutline,
  timeOutline,
  add,
  layersOutline,
  bookOutline,
  personOutline,
  folderOpenOutline,
  notificationsOutline,
  listOutline,
  logOutOutline,
  moonOutline,
  sunnyOutline,
} from 'ionicons/icons';
import { useAppContext } from '../contexts/AppContext';
import { useThemeContext } from '../contexts/ThemeContext';
import useAuth from '../hooks/useAuth';
import notificationService from '../services/notificationService';

import Home from './Home/Home';
import Timeline from './Timeline/Timeline';
import CardCreate from './CardCreate/CardCreate';
import CardList from './CardList/CardList';
import CardDetail from './CardDetail/CardDetail';
import AreaManage from './AreaManage/AreaManage';
import Recommendations from './Recommendations/Recommendations';
import Profile from './Profile/Profile';
import Notifications from './Notifications/Notifications';
import AppLogs from './AppLogs/AppLogs';

import './Tabs.css';

const Tabs: React.FC = () => {
  const history = useHistory();
  const location = useLocation();
  const { currentUser } = useAppContext();
  const { logout } = useAuth();
  const { theme, toggleTheme } = useThemeContext();
  const [unreadCount, setUnreadCount] = useState(0);
  const [isPortrait, setIsPortrait] = useState(window.innerHeight > window.innerWidth);
  const [screenWidth, setScreenWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
      setScreenWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!currentUser) return;

    const updateUnreadCount = () => {
      notificationService.getUnreadCount(currentUser.id).then(setUnreadCount);
    };

    updateUnreadCount();
    const interval = setInterval(updateUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const showBottomBar = isPortrait && screenWidth >= 360;

  const hiddenElementsPaths = ['/tabs/card-create', '/tabs/card-detail'];
  const shouldHideOverlay = hiddenElementsPaths.some(path =>
    location.pathname.startsWith(path)
  );

  const handleLogout = async () => {
    await logout();
    history.push('/login');
  };

  return (
    <>
      <IonMenu contentId="main-content" type="overlay">
        <IonHeader>
          <IonToolbar>
            <IonTitle>Eruditor</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent>
          <IonList style={{ 'background': 'transparent' }}>

            {!showBottomBar && (
              <>
                <IonMenuToggle autoHide={false}>
                  <IonItem routerLink="/tabs/home" lines="none" button detail={false}>
                    <IonIcon icon={gitNetworkOutline} slot="start" />
                    <IonLabel>Diagrama de Cordas</IonLabel>
                  </IonItem>
                </IonMenuToggle>
                <IonMenuToggle autoHide={false}>
                  <IonItem routerLink="/tabs/timeline" lines="none" button detail={false}>
                    <IonIcon icon={timeOutline} slot="start" />
                    <IonLabel>Linha do Tempo</IonLabel>
                  </IonItem>
                </IonMenuToggle>
                <IonMenuToggle autoHide={false}>
                  <IonItem routerLink="/tabs/card-create" lines="none" button detail={false}>
                    <IonIcon icon={add} slot="start" />
                    <IonLabel>Novo Cartão</IonLabel>
                  </IonItem>
                </IonMenuToggle>
                <IonMenuToggle autoHide={false}>
                  <IonItem routerLink="/tabs/cards" lines="none" button detail={false}>
                    <IonIcon icon={layersOutline} slot="start" />
                    <IonLabel>Meus Cartões</IonLabel>
                  </IonItem>
                </IonMenuToggle>
                <IonMenuToggle autoHide={false}>
                  <IonItem routerLink="/tabs/recommendations" lines="none" button detail={false}>
                    <IonIcon icon={bookOutline} slot="start" />
                    <IonLabel>Recomendações</IonLabel>
                  </IonItem>
                </IonMenuToggle>

                <div className="menu-divider" />
              </>
            )}

            <IonMenuToggle autoHide={false}>
              <IonItem routerLink="/tabs/areas" lines="none" button detail={false}>
                <IonIcon icon={folderOpenOutline} slot="start" />
                <IonLabel>Minhas Áreas</IonLabel>
              </IonItem>
            </IonMenuToggle>
            <IonMenuToggle autoHide={false}>
              <IonItem routerLink="/tabs/notifications" lines="none" button detail={false}>
                <IonIcon icon={notificationsOutline} slot="start" />
                <IonLabel>Notificações</IonLabel>
                {unreadCount > 0 && (
                  <IonBadge slot="end">{unreadCount}</IonBadge>
                )}
              </IonItem>
            </IonMenuToggle>
            <IonMenuToggle autoHide={false}>
              <IonItem routerLink="/tabs/logs" lines="none" button detail={false}>
                <IonIcon icon={listOutline} slot="start" />
                <IonLabel>Atividade</IonLabel>
              </IonItem>
            </IonMenuToggle>
            <IonMenuToggle autoHide={false}>
              <IonItem routerLink="/tabs/profile" lines="none" button detail={false}>
                <IonIcon icon={personOutline} slot="start" />
                <IonLabel>Conta</IonLabel>
              </IonItem>
            </IonMenuToggle>

            <IonMenuToggle autoHide={false}>
              <IonItem button lines="none" detail={false} onClick={toggleTheme}>
                <IonIcon icon={theme === 'dark' ? sunnyOutline : moonOutline} slot="start" />
                <IonLabel>{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</IonLabel>
              </IonItem>
            </IonMenuToggle>

            <div className="menu-divider" />

            <IonItem button lines="none" onClick={handleLogout} detail={false}>
              <IonIcon icon={logOutOutline} slot="start" color="danger" />
              <IonLabel style={{ color: 'var(--eruditor-error)' }}>Sair</IonLabel>
            </IonItem>

          </IonList>
        </IonContent>
      </IonMenu>

      <IonTabs>
        <IonRouterOutlet id="main-content">
          <Redirect exact path="/tabs" to="/tabs/home" />
          <Route path="/tabs/home" component={Home} exact />
          <Route path="/tabs/timeline" component={Timeline} exact />
          <Route path="/tabs/card-create" component={CardCreate} exact />
          <Route path="/tabs/cards" component={CardList} exact />
          <Route path="/tabs/card-detail/:id" component={CardDetail} exact />
          <Route path="/tabs/areas" component={AreaManage} exact />
          <Route path="/tabs/recommendations" component={Recommendations} exact />
          <Route path="/tabs/profile" component={Profile} exact />
          <Route path="/tabs/notifications" component={Notifications} exact />
          <Route path="/tabs/logs" component={AppLogs} exact />
        </IonRouterOutlet>

        {!shouldHideOverlay && showBottomBar && (
          <IonTabBar slot="bottom" className="eruditor-tab-bar">

            <IonTabButton tab="home" href="/tabs/home" className="eruditor-tab-button">
              <IonIcon icon={gitNetworkOutline} />
              <IonLabel>Diagrama</IonLabel>
            </IonTabButton>

            <IonTabButton tab="timeline" href="/tabs/timeline" className="eruditor-tab-button">
              <IonIcon icon={timeOutline} />
              <IonLabel>Timeline</IonLabel>
            </IonTabButton>

            <IonTabButton tab="" disabled className="eruditor-tab-button eruditor-tab-button-center" />

            <IonTabButton tab="cards" href="/tabs/cards" className="eruditor-tab-button">
              <IonIcon icon={layersOutline} />
              <IonLabel>Cartões</IonLabel>
            </IonTabButton>

            <IonTabButton tab="recommendations" href="/tabs/recommendations" className="eruditor-tab-button">
              <IonIcon icon={bookOutline} />
              <IonLabel>Recomend.</IonLabel>
            </IonTabButton>

          </IonTabBar>
        )}
      </IonTabs>

      {!shouldHideOverlay && showBottomBar && (
        <IonFab
          vertical="bottom"
          horizontal="center"
          style={{ marginBottom: 15 }}
        >
          <IonFabButton
            size="small"
            onClick={() => history.push('/tabs/card-create')}
            style={{
              '--background': 'var(--eruditor-accent-primary)',
              '--color': 'white',
              '--box-shadow': '0 4px 16px rgba(216, 27, 96, 0.4)',
              width: 50,
              height: 50,
            } as React.CSSProperties}
          >
            <IonIcon icon={add} style={{ fontSize: 28 }} />
          </IonFabButton>
        </IonFab>
      )}

      {!shouldHideOverlay && !showBottomBar && (
        <IonFab vertical="bottom" horizontal="end" style={{ marginBottom: 16, marginRight: 16 }}>
          <IonFabButton
            size="small"
            onClick={() => history.push('/tabs/card-create')}
            style={{
              '--background': 'var(--eruditor-accent-primary)',
              '--color': 'white',
              '--box-shadow': '0 4px 16px rgba(216, 27, 96, 0.4)',
              width: 50,
              height: 50,
            } as React.CSSProperties}
          >
            <IonIcon icon={add} style={{ fontSize: 28 }} />
          </IonFabButton>
        </IonFab>
      )}
    </>
  );
};

export default Tabs;
