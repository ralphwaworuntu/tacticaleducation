'use strict';
// Render only after the operator supplies the verified production settings.
// The native Windows path deliberately has no default for casing.
function render({lowerCase,charset,collation,sqlMode}) {
  if(lowerCase!==1) throw Error('E_NATIVE_CASING');
  if(!/^[a-z][a-z0-9]{0,31}$/.test(charset??'') || !/^[a-z][a-z0-9_]{0,63}$/.test(collation??'') ||
     !collation.startsWith(charset+'_') || typeof sqlMode!=='string' || (sqlMode!==''&&!/^[A-Z0-9_]+(?:,[A-Z0-9_]+)*$/.test(sqlMode))) throw Error('E_MYSQL_SETTINGS');
  const root='C:/TacticalAI/MySQL8046';
  return ['[mysqld]','basedir='+root+'/mysql-8.0.46-winx64','datadir='+root+'/data','tmpdir='+root+'/tmp','log-error='+root+'/log/mysql.err','bind-address=127.0.0.1','port=3316','mysqlx=OFF','local_infile=OFF','named_pipe=OFF','shared_memory=OFF','lower_case_table_names=1','character-set-server='+charset,'collation-server='+collation,'sql_mode='+sqlMode,''].join('\n');
}
module.exports={render};
